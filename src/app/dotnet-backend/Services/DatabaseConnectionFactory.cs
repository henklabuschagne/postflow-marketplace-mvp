using Microsoft.Data.SqlClient;
using System.Data.Common;

namespace PostFlow.API.Services
{
    public interface IDatabaseConnectionFactory
    {
        DbConnection CreateConnection();
        string GetConnectionString();
    }

    public class SqlServerConnectionFactory : IDatabaseConnectionFactory
    {
        private readonly string _connectionString;

        public SqlServerConnectionFactory(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? throw new InvalidOperationException("DefaultConnection string is not configured");
        }

        public DbConnection CreateConnection()
        {
            return new SqlConnection(_connectionString);
        }

        public string GetConnectionString()
        {
            return _connectionString;
        }
    }
}
