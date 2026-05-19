using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace PostFlow.API.Services
{
    /// <summary>
    /// AI Credential Encryption Service — AES-256-GCM encryption for BYOK API keys.
    ///
    /// Storage format: Base64( nonce[12] || ciphertext[n] || tag[16] )
    ///
    /// In production, the encryption key should be sourced from:
    ///   - Azure Key Vault (recommended for Azure deployments)
    ///   - AWS KMS (recommended for AWS deployments)
    ///   - HashiCorp Vault
    ///   - Environment variable injected by orchestrator (Kubernetes secret, etc.)
    ///
    /// This implementation uses a configurable key from appsettings or env var,
    /// falling back to a derived key from the JWT secret as a last resort.
    /// </summary>
    public interface IAICredentialEncryptionService
    {
        /// <summary>
        /// Encrypt a credentials dictionary to a Base64 string using AES-256-GCM.
        /// </summary>
        string Encrypt(Dictionary<string, string> credentials);

        /// <summary>
        /// Decrypt a Base64 string back to a credentials dictionary.
        /// Falls back to legacy Base64-only decoding for pre-migration data.
        /// </summary>
        Dictionary<string, string> Decrypt(string encrypted);

        /// <summary>
        /// Mask credential values for safe display (e.g., "sk-ab****wxyz").
        /// </summary>
        Dictionary<string, string> Mask(Dictionary<string, string> credentials);
    }

    public class AICredentialEncryptionService : IAICredentialEncryptionService
    {
        private readonly byte[] _key;
        private readonly ILogger<AICredentialEncryptionService> _logger;

        // AES-256-GCM constants
        private const int NonceSize = 12;   // 96-bit nonce (recommended for GCM)
        private const int TagSize = 16;     // 128-bit authentication tag

        public AICredentialEncryptionService(IConfiguration configuration, ILogger<AICredentialEncryptionService> logger)
        {
            _logger = logger;

            // Priority 1: Dedicated AI encryption key from config/env
            var keyString = configuration["AI:EncryptionKey"]
                ?? Environment.GetEnvironmentVariable("POSTFLOW_AI_ENCRYPTION_KEY");

            if (!string.IsNullOrEmpty(keyString))
            {
                // If it's a Base64-encoded 32-byte key, decode it
                if (keyString.Length == 44 && keyString.EndsWith("="))
                {
                    try
                    {
                        _key = Convert.FromBase64String(keyString);
                        if (_key.Length == 32) return;
                    }
                    catch { /* fall through to hash-based derivation */ }
                }

                // Otherwise, derive a 256-bit key from the provided string using HKDF
                _key = DeriveKey(keyString, "PostFlow-AI-BYOK-Credentials");
                return;
            }

            // Priority 2: Derive from the JWT secret (ensures key exists when AI config is available)
            var jwtSecret = configuration["Jwt:Secret"];
            if (!string.IsNullOrEmpty(jwtSecret))
            {
                _key = DeriveKey(jwtSecret, "PostFlow-AI-BYOK-Credentials");
                _logger.LogWarning(
                    "AI credential encryption key derived from JWT secret. " +
                    "For production, set AI:EncryptionKey in configuration or POSTFLOW_AI_ENCRYPTION_KEY env var.");
                return;
            }

            // Priority 3: Deterministic fallback (NOT secure — development only)
            _logger.LogError(
                "No encryption key available for AI credentials. Using insecure fallback. " +
                "Set AI:EncryptionKey or Jwt:Secret before deploying to production.");
            _key = DeriveKey("PostFlow-Development-Insecure-Key", "PostFlow-AI-BYOK-Credentials");
        }

        public string Encrypt(Dictionary<string, string> credentials)
        {
            var json = JsonSerializer.Serialize(credentials);
            var plaintext = Encoding.UTF8.GetBytes(json);

            // Generate a random nonce for each encryption operation
            var nonce = new byte[NonceSize];
            RandomNumberGenerator.Fill(nonce);

            var ciphertext = new byte[plaintext.Length];
            var tag = new byte[TagSize];

            using var aes = new AesGcm(_key, TagSize);
            aes.Encrypt(nonce, plaintext, ciphertext, tag);

            // Pack: nonce || ciphertext || tag
            var result = new byte[NonceSize + ciphertext.Length + TagSize];
            Buffer.BlockCopy(nonce, 0, result, 0, NonceSize);
            Buffer.BlockCopy(ciphertext, 0, result, NonceSize, ciphertext.Length);
            Buffer.BlockCopy(tag, 0, result, NonceSize + ciphertext.Length, TagSize);

            return Convert.ToBase64String(result);
        }

        public Dictionary<string, string> Decrypt(string encrypted)
        {
            if (string.IsNullOrEmpty(encrypted))
                return new Dictionary<string, string>();

            try
            {
                var combined = Convert.FromBase64String(encrypted);

                // Check minimum size: nonce(12) + at least 1 byte ciphertext + tag(16) = 29 bytes
                if (combined.Length < NonceSize + TagSize + 1)
                {
                    // Too short for AES-GCM format — try legacy Base64-only decoding
                    return DecryptLegacy(encrypted);
                }

                // Unpack: nonce || ciphertext || tag
                var nonce = new byte[NonceSize];
                var ciphertextLength = combined.Length - NonceSize - TagSize;
                var ciphertext = new byte[ciphertextLength];
                var tag = new byte[TagSize];

                Buffer.BlockCopy(combined, 0, nonce, 0, NonceSize);
                Buffer.BlockCopy(combined, NonceSize, ciphertext, 0, ciphertextLength);
                Buffer.BlockCopy(combined, NonceSize + ciphertextLength, tag, 0, TagSize);

                var plaintext = new byte[ciphertextLength];
                using var aes = new AesGcm(_key, TagSize);
                aes.Decrypt(nonce, ciphertext, tag, plaintext);

                var json = Encoding.UTF8.GetString(plaintext);
                return JsonSerializer.Deserialize<Dictionary<string, string>>(json)
                    ?? new Dictionary<string, string>();
            }
            catch (CryptographicException)
            {
                // AES-GCM decryption failed — try legacy format
                _logger.LogWarning("AES-GCM decryption failed, attempting legacy Base64 decode");
                return DecryptLegacy(encrypted);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to decrypt AI credentials");
                return new Dictionary<string, string>();
            }
        }

        public Dictionary<string, string> Mask(Dictionary<string, string> credentials)
        {
            var masked = new Dictionary<string, string>();
            foreach (var (key, value) in credentials)
            {
                if (string.IsNullOrEmpty(value) || value.Length <= 8)
                    masked[key] = "****";
                else
                    masked[key] = value[..4] + new string('*', value.Length - 8) + value[^4..];
            }
            return masked;
        }

        /// <summary>
        /// Decode credentials stored in the legacy format (plain Base64-encoded JSON).
        /// This allows seamless migration — existing credentials are decrypted with the
        /// old method, and will be re-encrypted with AES-GCM on the next save/update.
        /// </summary>
        private Dictionary<string, string> DecryptLegacy(string base64)
        {
            try
            {
                var bytes = Convert.FromBase64String(base64);
                var json = Encoding.UTF8.GetString(bytes);
                var result = JsonSerializer.Deserialize<Dictionary<string, string>>(json);
                if (result != null)
                {
                    _logger.LogInformation(
                        "Decrypted AI credentials using legacy Base64 format. " +
                        "Credentials will be re-encrypted with AES-256-GCM on next save.");
                    return result;
                }
            }
            catch { /* not valid legacy format either */ }

            return new Dictionary<string, string>();
        }

        /// <summary>
        /// Derive a 256-bit key from an input string using HKDF (HMAC-based Key Derivation Function).
        /// </summary>
        private static byte[] DeriveKey(string input, string context)
        {
            var inputBytes = Encoding.UTF8.GetBytes(input);
            var salt = Encoding.UTF8.GetBytes("PostFlow-BYOK-Salt-v1");
            var info = Encoding.UTF8.GetBytes(context);

            return HKDF.DeriveKey(HashAlgorithmName.SHA256, inputBytes, 32, salt, info);
        }
    }
}
