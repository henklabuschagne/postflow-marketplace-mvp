using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public interface IFileComparisonService
    {
        Task<object> CompareFilesAsync(Guid projectId, Guid file1Id, Guid file2Id, Guid userId);
        Task<List<object>> GetComparisonHistoryAsync(Guid projectId, Guid userId);
        Task<object> GetComparisonAsync(Guid comparisonId, Guid userId);
        Task<List<FileComparisonDto>> GetComparisonsAsync(Guid companyId, Guid projectId);
        Task<FileComparisonDto> CreateComparisonAsync(CreateComparisonDto dto, Guid? userId);
        Task<ComparisonDiffDto> CompareVersionsAsync(Guid fileId, Guid version1Id, Guid version2Id, string comparisonType);
        Task DeleteComparisonAsync(Guid comparisonId, Guid? userId = null);
        Task<VisualDiffResponseDto> GetVisualDiffAsync(Guid version1Id, Guid version2Id);
    }
}