// Google Drive Integration Service
// Connects to .NET backend API for streaming video/audio from Google Drive

const API_BASE_URL = 'http://localhost:5000/api/googledrive';

export interface GoogleDriveFile {
  fileId: number; // Our database ID
  externalFileId: string; // Google Drive file ID
  fileName: string;
  fileType: 'video' | 'audio' | 'image' | 'other';
  mimeType: string;
  fileSize?: number;
  duration?: number;
  thumbnailUrl?: string;
  webViewLink?: string;
  streamingUrl: string;
  createdDate: string;
}

export interface GoogleDriveBrowseFile {
  fileId: string; // Google Drive file ID
  fileName: string;
  fileType: 'video' | 'audio' | 'image' | 'other' | 'folder';
  mimeType: string;
  fileSize?: number;
  duration?: number;
  thumbnailUrl?: string;
  webViewLink?: string;
  streamingUrl: string;
  createdDate: string;
  isFolder: boolean;
}

// Type for selected files in browser (before linking to DB)
export interface GoogleDriveFileForSelection {
  fileId: string; // Google Drive file ID
  fileName: string;
  fileType: 'video' | 'audio' | 'image' | 'other';
  mimeType: string;
  fileSize?: number;
  duration?: number;
  thumbnailUrl?: string;
  webViewLink?: string;
  streamingUrl: string;
  createdDate: string;
}

export interface LinkGoogleDriveFileRequest {
  projectId: number;
  versionId: number;
  googleDriveFileId: string;
  userId: number;
}

export interface GoogleDriveAuthResponse {
  connectionId: number;
  providerName: string;
  isConnected: boolean;
  expiresAt?: string;
  message: string;
}

class GoogleDriveService {
  /**
   * Get Google Drive OAuth authorization URL
   */
  async getAuthorizationUrl(userId: number): Promise<string> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/url?userId=${userId}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to get authorization URL');
      }

      const data = await response.json();
      return data.authUrl;
    } catch (error) {
      console.error('Error getting Google Drive auth URL:', error);
      throw error;
    }
  }

  /**
   * Initiate Google Drive OAuth flow (opens popup)
   */
  async connectGoogleDrive(userId: number): Promise<void> {
    try {
      const authUrl = await this.getAuthorizationUrl(userId);
      
      // Open OAuth in popup
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const popup = window.open(
        authUrl,
        'Google Drive Authorization',
        `width=${width},height=${height},left=${left},top=${top}`
      );

      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }

      // Wait for popup to close or callback
      return new Promise((resolve, reject) => {
        const checkPopup = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkPopup);
            // Check URL params for success/error
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('success') === 'true') {
              resolve();
            } else if (urlParams.get('error')) {
              reject(new Error(urlParams.get('error') || 'Authentication failed'));
            }
          }
        }, 500);

        // Timeout after 5 minutes
        setTimeout(() => {
          clearInterval(checkPopup);
          if (!popup.closed) {
            popup.close();
          }
          reject(new Error('Authentication timeout'));
        }, 300000);
      });
    } catch (error) {
      console.error('Error connecting Google Drive:', error);
      throw error;
    }
  }

  /**
   * Check if user has connected Google Drive
   */
  async checkConnectionStatus(userId: number): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/status?userId=${userId}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      return data.isConnected || false;
    } catch (error) {
      console.error('Error checking Google Drive connection status:', error);
      return false;
    }
  }

  /**
   * Shorthand for checkConnectionStatus
   */
  async isConnected(userId: number): Promise<boolean> {
    return this.checkConnectionStatus(userId);
  }

  /**
   * Shorthand for connectGoogleDrive
   */
  async connect(userId: number): Promise<void> {
    return this.connectGoogleDrive(userId);
  }

  /**
   * Link a Google Drive file to a project version
   */
  async linkFile(request: LinkGoogleDriveFileRequest): Promise<GoogleDriveFile> {
    try {
      const response = await fetch(`${API_BASE_URL}/link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to link file');
      }

      return await response.json();
    } catch (error) {
      console.error('Error linking Google Drive file:', error);
      throw error;
    }
  }

  /**
   * Get streaming URL for a file
   */
  getStreamingUrl(fileId: number, userId: number): string {
    return `${API_BASE_URL}/stream/${fileId}?userId=${userId}`;
  }

  /**
   * Get file information
   */
  async getFileInfo(fileId: number): Promise<GoogleDriveFile> {
    try {
      const response = await fetch(`${API_BASE_URL}/file/${fileId}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to get file info');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting file info:', error);
      throw error;
    }
  }

  /**
   * Get all files for a version
   */
  async getVersionFiles(versionId: number): Promise<GoogleDriveFile[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/version/${versionId}/files`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to get version files');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting version files:', error);
      throw error;
    }
  }

  /**
   * Browse Google Drive files and folders
   */
  async browseFiles(userId: number, folderId?: string): Promise<GoogleDriveBrowseFile[]> {
    try {
      const url = folderId 
        ? `${API_BASE_URL}/browse?userId=${userId}&folderId=${folderId}`
        : `${API_BASE_URL}/browse?userId=${userId}`;
      
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to browse files');
      }

      return await response.json();
    } catch (error) {
      console.error('Error browsing Google Drive files:', error);
      throw error;
    }
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes?: number): string {
    if (!bytes) return 'Unknown size';
    
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }

  /**
   * Format duration for display (seconds to HH:MM:SS)
   */
  formatDuration(seconds?: number): string {
    if (!seconds) return '--:--';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
}

export const googleDriveService = new GoogleDriveService();