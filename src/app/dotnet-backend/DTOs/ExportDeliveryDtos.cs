using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // ── Export Jobs ────────────────────────────────────────────────────

    public class ExportJobDto
    {
        public Guid Id { get; set; }
        public string ProjectId { get; set; } = string.Empty;
        public string? DeliverableId { get; set; }
        public string Format { get; set; } = string.Empty;
        public string Status { get; set; } = "pending";
        public int Progress { get; set; }
        public string? FileUrl { get; set; }
        public long? FileSize { get; set; }
        public Dictionary<string, object>? Options { get; set; }
        public string? ErrorMessage { get; set; }
        public string CreatedBy { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
    }

    public class CreateExportJobDto
    {
        public string ProjectId { get; set; } = string.Empty;
        public string? DeliverableId { get; set; }
        public string Format { get; set; } = string.Empty;
        public Dictionary<string, object>? Options { get; set; }
        public List<ExportItemDto>? Items { get; set; }
    }

    public class ExportItemDto
    {
        public string Id { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
    }

    // ── Delivery Packages ─────────────────────────────────────────────

    public class DeliveryPackageDto
    {
        public Guid Id { get; set; }
        public string DeliverableId { get; set; } = string.Empty;
        public string? ProjectId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "draft";
        public string? Recipient { get; set; }
        public DateTime? DeliveryDate { get; set; }
        public Dictionary<string, object>? Specs { get; set; }
        public List<DeliveryAssetDto>? Assets { get; set; }
        public string CreatedBy { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CreateDeliveryPackageDto
    {
        public string DeliverableId { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? Recipient { get; set; }
        public DateTime? DeliveryDate { get; set; }
        public Dictionary<string, object>? Specs { get; set; }
    }

    public class UpdateDeliveryPackageDto
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
        public string? Status { get; set; }
        public string? Recipient { get; set; }
        public DateTime? DeliveryDate { get; set; }
    }

    public class DeliveryAssetDto
    {
        public Guid Id { get; set; }
        public Guid PackageId { get; set; }
        public string VersionId { get; set; } = string.Empty;
        public string AssetType { get; set; } = string.Empty;
        public string? FileName { get; set; }
        public long? FileSize { get; set; }
        public string? Format { get; set; }
        public string QcStatus { get; set; } = "pending";
        public DateTime CreatedAt { get; set; }
    }

    public class AddDeliveryAssetDto
    {
        public string VersionId { get; set; } = string.Empty;
        public string AssetType { get; set; } = string.Empty;
        public string? FileName { get; set; }
        public string? Format { get; set; }
    }
}
