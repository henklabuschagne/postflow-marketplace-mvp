using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/analytics")]
    public class AnalyticsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<AnalyticsController> _logger;

        public AnalyticsController(IConfiguration configuration, ILogger<AnalyticsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/v1/analytics/revenue-trend
        [HttpGet("revenue-trend")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> GetRevenueTrend([FromQuery] int months = 12)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        period_date,
                        total_revenue,
                        mrr,
                        arr,
                        active_subscriptions,
                        new_subscriptions,
                        churned_subscriptions
                    FROM platform_revenue_stats
                    WHERE period_date >= DATEADD(MONTH, -@months, GETUTCDATE())
                    ORDER BY period_date DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("months", months);

                var trend = new List<RevenueTrendData>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    trend.Add(new RevenueTrendData
                    {
                        PeriodDate = reader.GetDateTime(0),
                        TotalRevenue = reader.GetDecimal(1),
                        Mrr = reader.GetDecimal(2),
                        Arr = reader.GetDecimal(3),
                        ActiveSubscriptions = reader.GetInt32(4),
                        NewSubscriptions = reader.GetInt32(5),
                        ChurnedSubscriptions = reader.GetInt32(6)
                    });
                }

                return Ok(trend);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching revenue trend");
                return StatusCode(500, new { error = "Failed to fetch revenue trend" });
            }
        }

        // GET: api/v1/analytics/revenue-by-tier
        [HttpGet("revenue-by-tier")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> GetRevenueByTier()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT \n                        cs.tier,
                        pt.name as tier_name,
                        COUNT(*) as subscription_count,
                        SUM(CASE 
                            WHEN cs.billing_period = 'monthly' THEN pt.price_monthly
                            ELSE pt.price_yearly / 12
                        END) as monthly_revenue,
                        SUM(CASE WHEN cs.is_trial = 1 THEN 1 ELSE 0 END) as trial_count
                    FROM company_subscriptions cs
                    JOIN pricing_tiers pt ON pt.tier = cs.tier
                    WHERE cs.is_active = 1
                    GROUP BY cs.tier, pt.name, pt.display_order
                    ORDER BY pt.display_order";

                await using var cmd = new SqlCommand(query, conn);

                var revenueByTier = new List<RevenueByTierData>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    revenueByTier.Add(new RevenueByTierData
                    {
                        Tier = reader.GetString(0),
                        TierName = reader.GetString(1),
                        SubscriptionCount = reader.GetInt32(2),
                        MonthlyRevenue = reader.GetDecimal(3),
                        TrialCount = reader.GetInt32(4)
                    });
                }

                return Ok(revenueByTier);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching revenue by tier");
                return StatusCode(500, new { error = "Failed to fetch revenue by tier" });
            }
        }

        // GET: api/v1/analytics/churn-metrics
        [HttpGet("churn-metrics")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> GetChurnMetrics()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    WITH monthly_stats AS (
                        SELECT 
                            DATEFROMPARTS(YEAR(period_date), MONTH(period_date), 1) as month,
                            SUM(active_subscriptions) as active_subs,
                            SUM(churned_subscriptions) as churned_subs,
                            SUM(new_subscriptions) as new_subs
                        FROM platform_revenue_stats
                        WHERE period_date >= DATEADD(MONTH, -6, GETUTCDATE())
                        GROUP BY DATEFROMPARTS(YEAR(period_date), MONTH(period_date), 1)
                    )
                    SELECT 
                        month,
                        active_subs,
                        churned_subs,
                        new_subs,
                        CASE 
                            WHEN active_subs > 0 THEN (CAST(churned_subs AS FLOAT) / CAST(active_subs AS FLOAT) * 100)
                            ELSE 0
                        END as churn_rate,
                        CASE 
                            WHEN active_subs > 0 THEN (CAST(new_subs AS FLOAT) / CAST(active_subs AS FLOAT) * 100)
                            ELSE 0
                        END as growth_rate
                    FROM monthly_stats
                    ORDER BY month DESC";

                await using var cmd = new SqlCommand(query, conn);

                var metrics = new List<ChurnMetricData>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    metrics.Add(new ChurnMetricData
                    {
                        Month = reader.GetDateTime(0),
                        ActiveSubscriptions = reader.GetInt32(1),
                        ChurnedSubscriptions = reader.GetInt32(2),
                        NewSubscriptions = reader.GetInt32(3),
                        ChurnRate = (decimal)reader.GetDouble(4),
                        GrowthRate = (decimal)reader.GetDouble(5)
                    });
                }

                return Ok(metrics);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching churn metrics");
                return StatusCode(500, new { error = "Failed to fetch churn metrics" });
            }
        }

        // GET: api/v1/analytics/top-customers
        [HttpGet("top-customers")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> GetTopCustomers([FromQuery] int limit = 10)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        c.id,
                        c.name,
                        cs.tier,
                        pt.name as tier_name,
                        cs.subscription_starts_at,
                        CASE 
                            WHEN cs.billing_period = 'monthly' THEN pt.price_monthly
                            ELSE pt.price_yearly / 12
                        END as monthly_value,
                        COALESCE(SUM(i.total_amount), 0) as lifetime_value,
                        COUNT(DISTINCT p.id) as project_count,
                        COUNT(DISTINCT u.id) as user_count
                    FROM companies c
                    JOIN company_subscriptions cs ON cs.company_id = c.id
                    JOIN pricing_tiers pt ON pt.tier = cs.tier
                    LEFT JOIN invoices i ON i.company_id = c.id AND i.status = 'paid'
                    LEFT JOIN projects p ON p.company_id = c.id
                    LEFT JOIN users u ON u.company_id = c.id
                    WHERE cs.is_active = 1
                    GROUP BY c.id, c.name, cs.tier, pt.name, cs.subscription_starts_at, cs.billing_period, pt.price_monthly, pt.price_yearly
                    ORDER BY lifetime_value DESC
                    OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("limit", limit);

                var customers = new List<TopCustomerData>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    customers.Add(new TopCustomerData
                    {
                        CompanyId = reader.GetGuid(0),
                        CompanyName = reader.GetString(1),
                        Tier = reader.GetString(2),
                        TierName = reader.GetString(3),
                        SubscriptionStartDate = reader.GetDateTime(4),
                        MonthlyValue = reader.GetDecimal(5),
                        LifetimeValue = reader.GetDecimal(6),
                        ProjectCount = reader.GetInt32(7),
                        UserCount = reader.GetInt32(8)
                    });
                }

                return Ok(customers);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching top customers");
                return StatusCode(500, new { error = "Failed to fetch top customers" });
            }
        }

        // GET: api/v1/analytics/summary
        [HttpGet("summary")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> GetAnalyticsSummary()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    WITH current_period AS (
                        SELECT * FROM platform_revenue_stats
                        WHERE period_date = (SELECT MAX(period_date) FROM platform_revenue_stats)
                    ),
                    previous_period AS (
                        SELECT * FROM platform_revenue_stats
                        WHERE period_date = (
                            SELECT MAX(period_date) FROM platform_revenue_stats
                            WHERE period_date < (SELECT MAX(period_date) FROM platform_revenue_stats)
                        )
                    ),
                    lifetime_stats AS (
                        SELECT 
                            COUNT(DISTINCT company_id) as total_customers,
                            COALESCE(SUM(total_amount), 0) as total_revenue
                        FROM invoices
                        WHERE status = 'paid'
                    )
                    SELECT 
                        cp.mrr as current_mrr,
                        cp.arr as current_arr,
                        cp.active_subscriptions,
                        cp.new_subscriptions as new_this_period,
                        cp.churned_subscriptions as churned_this_period,
                        pp.mrr as previous_mrr,
                        CASE 
                            WHEN pp.mrr > 0 THEN ((cp.mrr - pp.mrr) / pp.mrr * 100)
                            ELSE 0
                        END as mrr_growth_rate,
                        ls.total_customers,
                        ls.total_revenue,
                        CASE 
                            WHEN ls.total_customers > 0 THEN (ls.total_revenue / ls.total_customers)
                            ELSE 0
                        END as avg_customer_lifetime_value
                    FROM current_period cp
                    CROSS JOIN previous_period pp
                    CROSS JOIN lifetime_stats ls";

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "No analytics data available" });
                }

                var summary = new AnalyticsSummary
                {
                    CurrentMrr = reader.GetDecimal(0),
                    CurrentArr = reader.GetDecimal(1),
                    ActiveSubscriptions = reader.GetInt32(2),
                    NewSubscriptionsThisPeriod = reader.GetInt32(3),
                    ChurnedSubscriptionsThisPeriod = reader.GetInt32(4),
                    PreviousMrr = reader.GetDecimal(5),
                    MrrGrowthRate = (decimal)reader.GetDouble(6),
                    TotalCustomers = reader.GetInt32(7),
                    TotalRevenue = reader.GetDecimal(8),
                    AverageCustomerLifetimeValue = reader.GetDecimal(9)
                };

                return Ok(summary);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching analytics summary");
                return StatusCode(500, new { error = "Failed to fetch analytics summary" });
            }
        }
    }

    // DTOs
    public class RevenueTrendData
    {
        public DateTime PeriodDate { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal Mrr { get; set; }
        public decimal Arr { get; set; }
        public int ActiveSubscriptions { get; set; }
        public int NewSubscriptions { get; set; }
        public int ChurnedSubscriptions { get; set; }
    }

    public class RevenueByTierData
    {
        public string Tier { get; set; }
        public string TierName { get; set; }
        public int SubscriptionCount { get; set; }
        public decimal MonthlyRevenue { get; set; }
        public int TrialCount { get; set; }
    }

    public class ChurnMetricData
    {
        public DateTime Month { get; set; }
        public int ActiveSubscriptions { get; set; }
        public int ChurnedSubscriptions { get; set; }
        public int NewSubscriptions { get; set; }
        public decimal ChurnRate { get; set; }
        public decimal GrowthRate { get; set; }
    }

    public class TopCustomerData
    {
        public Guid CompanyId { get; set; }
        public string CompanyName { get; set; }
        public string Tier { get; set; }
        public string TierName { get; set; }
        public DateTime SubscriptionStartDate { get; set; }
        public decimal MonthlyValue { get; set; }
        public decimal LifetimeValue { get; set; }
        public int ProjectCount { get; set; }
        public int UserCount { get; set; }
    }

    public class AnalyticsSummary
    {
        public decimal CurrentMrr { get; set; }
        public decimal CurrentArr { get; set; }
        public int ActiveSubscriptions { get; set; }
        public int NewSubscriptionsThisPeriod { get; set; }
        public int ChurnedSubscriptionsThisPeriod { get; set; }
        public decimal PreviousMrr { get; set; }
        public decimal MrrGrowthRate { get; set; }
        public int TotalCustomers { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal AverageCustomerLifetimeValue { get; set; }
    }
}