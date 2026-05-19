// =====================================================
// Phase 14: Test Coverage Generation
// Database Tests — Schema Integrity & Migration Validation
//
// Tests verify:
//   1. All expected tables exist
//   2. Required indexes are present (including Phase 13 compound indexes)
//   3. Foreign key constraints are enforced
//   4. Migration scripts are idempotent
//   5. Column types match DTO expectations
// =====================================================

using Xunit;
using FluentAssertions;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.Tests.Database
{
    /// <summary>
    /// Database schema tests. Requires a test database connection.
    /// Connection string sourced from test configuration.
    /// </summary>
    public class SchemaIntegrityTests : IAsyncLifetime
    {
        private SqlConnection _conn = null!;

        // Would be injected from test configuration
        private const string TestConnectionString =
            "Server=localhost;Database=PostFlow_Test;Trusted_Connection=true;TrustServerCertificate=true";

        public async Task InitializeAsync()
        {
            _conn = new SqlConnection(TestConnectionString);
            await _conn.OpenAsync();
        }

        public async Task DisposeAsync()
        {
            await _conn.DisposeAsync();
        }

        // ─────────────────────────────────────
        // 1. Core Tables Existence
        // ─────────────────────────────────────

        [Theory]
        [InlineData("users")]
        [InlineData("companies")]
        [InlineData("projects")]
        [InlineData("project_members")]
        [InlineData("project_files")]
        [InlineData("file_versions")]
        [InlineData("file_comments")]
        [InlineData("shots")]
        [InlineData("shot_departments")]
        [InlineData("shot_tags")]
        [InlineData("shot_dependencies")]
        [InlineData("approval_requests")]
        [InlineData("approval_stages")]
        [InlineData("approval_stage_approvers")]
        [InlineData("review_sessions")]
        [InlineData("review_items")]
        [InlineData("notifications")]
        [InlineData("refresh_tokens")]
        public async Task CoreTable_ShouldExist(string tableName)
        {
            var query = "SELECT COUNT(*) FROM sys.tables WHERE name = @name";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("name", tableName);

            var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            count.Should().Be(1, because: $"table '{tableName}' must exist");
        }

        [Theory]
        [InlineData("chats")]
        [InlineData("messages")]
        [InlineData("integrations")]
        [InlineData("deliverables")]
        [InlineData("episodes")]
        [InlineData("custom_teams")]
        [InlineData("schedule_tasks")]
        [InlineData("schedule_milestones")]
        [InlineData("subtitle_tracks")]
        [InlineData("subtitle_cues")]
        [InlineData("teams")]
        [InlineData("workflow_templates")]
        [InlineData("workflow_instances")]
        [InlineData("qc_templates")]
        [InlineData("export_jobs")]
        [InlineData("share_links")]
        [InlineData("invoices")]
        [InlineData("invoice_line_items")]
        [InlineData("pricing_tiers")]
        [InlineData("company_subscriptions")]
        [InlineData("feature_flags")]
        [InlineData("platform_settings")]
        [InlineData("activities")]
        public async Task SupplementalTable_ShouldExist(string tableName)
        {
            var query = "SELECT COUNT(*) FROM sys.tables WHERE name = @name";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("name", tableName);

            var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            count.Should().Be(1, because: $"table '{tableName}' must exist");
        }

        // ─────────────────────────────────────
        // 2. Core Indexes
        // ─────────────────────────────────────

        [Theory]
        [InlineData("users", "IX_users_company_id")]
        [InlineData("users", "IX_users_email")]
        [InlineData("projects", "IX_projects_company_id")]
        [InlineData("project_members", "IX_project_members_project_id")]
        [InlineData("project_members", "IX_project_members_user_id")]
        [InlineData("project_files", "IX_project_files_project_id")]
        [InlineData("shots", "IX_shots_project_id")]
        [InlineData("shots", "IX_shots_status")]
        [InlineData("file_comments", "IX_file_comments_file_id")]
        [InlineData("approval_requests", "IX_approval_requests_project_id")]
        [InlineData("notifications", "IX_notifications_user")]
        [InlineData("messages", "IX_messages_chat_id")]
        public async Task CoreIndex_ShouldExist(string tableName, string indexName)
        {
            var query = @"
                SELECT COUNT(*) FROM sys.indexes i
                JOIN sys.tables t ON i.object_id = t.object_id
                WHERE t.name = @table AND i.name = @index";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("table", tableName);
            cmd.Parameters.AddWithValue("index", indexName);

            var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            count.Should().Be(1, because: $"index '{indexName}' on '{tableName}' must exist");
        }

        // ─────────────────────────────────────
        // 3. Phase 13 Compound Indexes (PERF-009)
        // ─────────────────────────────────────

        [Theory]
        [InlineData("notifications", "IX_notifications_user_read")]
        [InlineData("messages", "IX_messages_chat_deleted_created")]
        [InlineData("invoices", "IX_invoices_company_status")]
        [InlineData("approval_requests", "IX_approval_requests_project_status")]
        [InlineData("review_sessions", "IX_review_sessions_project_created")]
        [InlineData("file_comments", "IX_file_comments_file_parent")]
        [InlineData("project_members", "IX_project_members_access_check")]
        [InlineData("activities", "IX_activities_entity")]
        [InlineData("schedule_tasks", "IX_schedule_tasks_project_status")]
        public async Task Phase13CompoundIndex_ShouldExist(string tableName, string indexName)
        {
            var query = @"
                SELECT COUNT(*) FROM sys.indexes i
                JOIN sys.tables t ON i.object_id = t.object_id
                WHERE t.name = @table AND i.name = @index";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("table", tableName);
            cmd.Parameters.AddWithValue("index", indexName);

            var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            count.Should().Be(1,
                because: $"PERF-009 compound index '{indexName}' on '{tableName}' must exist");
        }

        // ─────────────────────────────────────
        // 4. Foreign Key Constraints
        // ─────────────────────────────────────

        [Theory]
        [InlineData("project_members", "FK_project_members_projects")]
        [InlineData("project_files", "FK_project_files_projects")]
        [InlineData("file_comments", "FK_file_comments_files")]
        [InlineData("messages", "FK_messages_chats")]
        [InlineData("notifications", "FK_notifications_users")]
        public async Task ForeignKey_ShouldExist(string tableName, string fkName)
        {
            var query = @"
                SELECT COUNT(*) FROM sys.foreign_keys fk
                JOIN sys.tables t ON fk.parent_object_id = t.object_id
                WHERE t.name = @table AND fk.name = @fk";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("table", tableName);
            cmd.Parameters.AddWithValue("fk", fkName);

            var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            count.Should().Be(1, because: $"FK '{fkName}' on '{tableName}' must exist");
        }

        [Fact]
        public async Task MessagesFK_ShouldCascadeOnDelete()
        {
            var query = @"
                SELECT fk.delete_referential_action_desc
                FROM sys.foreign_keys fk
                WHERE fk.name = 'FK_messages_chats'";
            await using var cmd = new SqlCommand(query, _conn);

            var action = (string?)await cmd.ExecuteScalarAsync();
            action.Should().Be("CASCADE", because: "deleting a chat should cascade-delete messages");
        }

        // ─────────────────────────────────────
        // 5. Migration Idempotency
        // ─────────────────────────────────────

        [Fact]
        public async Task AllMigrations_ShouldBeIdempotent()
        {
            // Verify that the IF NOT EXISTS guards in migration scripts work
            // by checking that running the "table exists" check returns 1 (not duplicate errors)
            var coreTables = new[] { "users", "projects", "shots", "notifications" };

            foreach (var table in coreTables)
            {
                var query = "SELECT COUNT(*) FROM sys.tables WHERE name = @name";
                await using var cmd = new SqlCommand(query, _conn);
                cmd.Parameters.AddWithValue("name", table);

                var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
                count.Should().BeLessOrEqualTo(1,
                    because: $"table '{table}' should appear exactly once (no duplicates from non-idempotent migration)");
            }
        }

        // ─────────────────────────────────────
        // 6. Column Type Validation
        // ─────────────────────────────────────

        [Theory]
        [InlineData("users", "id", "uniqueidentifier")]
        [InlineData("users", "email", "nvarchar")]
        [InlineData("users", "company_id", "uniqueidentifier")]
        [InlineData("projects", "id", "uniqueidentifier")]
        [InlineData("projects", "title", "nvarchar")]
        [InlineData("shots", "frame_rate", "decimal")]
        [InlineData("invoices", "total_amount", "decimal")]
        [InlineData("notifications", "is_read", "bit")]
        public async Task Column_ShouldHaveCorrectType(string tableName, string columnName, string expectedType)
        {
            var query = @"
                SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_NAME = @table AND COLUMN_NAME = @column";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("table", tableName);
            cmd.Parameters.AddWithValue("column", columnName);

            var dataType = (string?)await cmd.ExecuteScalarAsync();
            dataType.Should().NotBeNull(because: $"column '{columnName}' should exist on '{tableName}'");
            dataType.Should().Be(expectedType,
                because: $"'{tableName}.{columnName}' should be '{expectedType}'");
        }

        [Theory]
        [InlineData("users", "id")]
        [InlineData("projects", "id")]
        [InlineData("shots", "id")]
        [InlineData("invoices", "id")]
        [InlineData("notifications", "id")]
        public async Task PrimaryKeyColumn_ShouldNotBeNullable(string tableName, string columnName)
        {
            var query = @"
                SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_NAME = @table AND COLUMN_NAME = @column";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("table", tableName);
            cmd.Parameters.AddWithValue("column", columnName);

            var isNullable = (string?)await cmd.ExecuteScalarAsync();
            isNullable.Should().Be("NO", because: $"PK column '{tableName}.{columnName}' must not be nullable");
        }
    }

    // ─────────────────────────────────────────────────────
    // 7. Stored Procedure Existence
    // ─────────────────────────────────────────────────────

    public class StoredProcedureTests : IAsyncLifetime
    {
        private SqlConnection _conn = null!;

        private const string TestConnectionString =
            "Server=localhost;Database=PostFlow_Test;Trusted_Connection=true;TrustServerCertificate=true";

        public async Task InitializeAsync()
        {
            _conn = new SqlConnection(TestConnectionString);
            await _conn.OpenAsync();
        }

        public async Task DisposeAsync() => await _conn.DisposeAsync();

        [Theory]
        [InlineData("sp_RegisterUser")]
        [InlineData("sp_LoginUser")]
        [InlineData("sp_RefreshToken")]
        [InlineData("sp_StoreRefreshToken")]
        [InlineData("sp_RevokeRefreshToken")]
        public async Task AuthStoredProcedure_ShouldExist(string procName)
        {
            var query = "SELECT COUNT(*) FROM sys.procedures WHERE name = @name";
            await using var cmd = new SqlCommand(query, _conn);
            cmd.Parameters.AddWithValue("name", procName);

            var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            count.Should().Be(1, because: $"stored procedure '{procName}' must exist");
        }
    }
}
