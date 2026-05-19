using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.DependencyInjection;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace PostFlow.API.Jobs
{
    public class BillingBackgroundJob : BackgroundService
    {
        private readonly ILogger<BillingBackgroundJob> _logger;
        private readonly IServiceProvider _serviceProvider;

        // RES-004 fix: Track last run hour per task to prevent drift-based misses.
        // Key = task name, Value = last UTC hour the task ran.
        private readonly Dictionary<string, int> _lastRunHour = new();

        public BillingBackgroundJob(
            ILogger<BillingBackgroundJob> logger,
            IServiceProvider serviceProvider)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Billing Background Job started");

            // Wait a short time before starting to let the app initialize
            await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var now = DateTime.UtcNow;

                    using (var scope = _serviceProvider.CreateScope())
                    {
                        var billingService = scope.ServiceProvider.GetRequiredService<BillingAutomationService>();
                        var trialService = scope.ServiceProvider.GetRequiredService<TrialManagementService>();

                        // Daily at 2 AM UTC - Generate invoices on 1st of month
                        if (ShouldRunTask("monthly_invoices", now, targetHour: 2) && now.Day == 1)
                        {
                            await RunTask("monthly_invoices", now, () =>
                            {
                                _logger.LogInformation("Running monthly invoice generation...");
                                return billingService.GenerateMonthlyInvoices();
                            });
                        }

                        // Daily at 3 AM UTC - Check overdue invoices
                        if (ShouldRunTask("overdue_check", now, targetHour: 3))
                        {
                            await RunTask("overdue_check", now, () =>
                            {
                                _logger.LogInformation("Checking overdue invoices...");
                                return billingService.CheckOverdueInvoices();
                            });
                        }

                        // Daily at 10 AM UTC - Send payment reminders
                        if (ShouldRunTask("payment_reminders", now, targetHour: 10))
                        {
                            await RunTask("payment_reminders", now, () =>
                            {
                                _logger.LogInformation("Sending payment reminders...");
                                return billingService.SendPaymentReminders();
                            });
                        }

                        // Daily at 4 AM UTC - Update platform stats
                        if (ShouldRunTask("platform_stats", now, targetHour: 4))
                        {
                            await RunTask("platform_stats", now, () =>
                            {
                                _logger.LogInformation("Updating platform stats...");
                                return billingService.UpdatePlatformStats();
                            });
                        }

                        // SUB-012 fix: Daily at 5 AM UTC - Deactivate cancelled subscriptions past their end date
                        if (ShouldRunTask("expired_subscriptions", now, targetHour: 5))
                        {
                            await RunTask("expired_subscriptions", now, () =>
                            {
                                _logger.LogInformation("Processing expired paid subscriptions...");
                                return billingService.ProcessExpiredSubscriptions();
                            });
                        }

                        // Daily at 9 AM UTC - Check trial expirations
                        if (ShouldRunTask("trial_notifications", now, targetHour: 9))
                        {
                            await RunTask("trial_notifications", now, () =>
                            {
                                _logger.LogInformation("Checking trial expirations...");
                                return trialService.SendTrialExpirationNotifications();
                            });
                        }

                        // Daily at 11 PM UTC - Process expired trials
                        if (ShouldRunTask("expired_trials", now, targetHour: 23))
                        {
                            await RunTask("expired_trials", now, () =>
                            {
                                _logger.LogInformation("Processing expired trials...");
                                return trialService.ProcessExpiredTrials();
                            });
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in billing background job");
                }

                // RES-004 fix: Poll every 15 minutes instead of 1 hour to avoid drift-based misses
                await Task.Delay(TimeSpan.FromMinutes(15), stoppingToken);
            }

            _logger.LogInformation("Billing Background Job stopped");
        }

        /// <summary>
        /// Determines if a task should run: current hour matches target AND
        /// the task hasn't already run in this hour (prevents duplicate runs
        /// from the 15-minute polling interval).
        /// </summary>
        private bool ShouldRunTask(string taskName, DateTime now, int targetHour)
        {
            if (now.Hour != targetHour)
                return false;

            if (_lastRunHour.TryGetValue(taskName, out var lastHour) && lastHour == now.Hour)
                return false; // Already ran this hour

            return true;
        }

        /// <summary>
        /// Execute a task with error isolation and record the run hour.
        /// </summary>
        private async Task RunTask(string taskName, DateTime now, Func<Task> action)
        {
            try
            {
                await action();
                _lastRunHour[taskName] = now.Hour;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to execute background task: {TaskName}", taskName);
                // Still mark as run to prevent retry storm within the same hour
                _lastRunHour[taskName] = now.Hour;
            }
        }
    }
}