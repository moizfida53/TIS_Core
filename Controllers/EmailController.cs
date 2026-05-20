using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;
using System.Linq;
using System.Collections.Generic;

namespace TIS.Controllers;

/// <summary>
/// Manages email template viewing and editing for system notification emails.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class EmailController : Controller
{
    private readonly DB _db;

    public EmailController(DB db) => _db = db;

    public IActionResult Index()     => View();
    public IActionResult Templates() => View(nameof(Templates));

    [HttpGet]
    public IActionResult LoadTemplates()
    {
        var ds = _db.ExecuteStoredProcDataSet("sp_GetTemplates");

        // Prepare empty lists up front to use in object initializer
        var types = new List<TemplateType>();
        var countries = new List<Country>();
        var templates = new List<Template>();

        if (ds != null)
        {
            // Table 0: TemplateTypes (if present)
            if (ds.Tables.Count > 0 && ds.Tables[0].Rows.Count > 0)
            {
                types = ds.Tables[0].Rows.Cast<DataRow>()
                    .Select(r => new TemplateType { Id = Convert.ToInt32(r["Id"]), TemplateName = r["Template"].ToString()! })
                    .ToList();
            }

            // Table 1: Countries (if present)
            if (ds.Tables.Count > 1 && ds.Tables[1].Rows.Count > 0)
            {
                countries = ds.Tables[1].Rows.Cast<DataRow>()
                    .Select(r => new Country { CountryId = Convert.ToInt32(r["COUNTRYID"]), CountryName = r["COUNTRYNAME"].ToString()! })
                    .ToList();
            }

            // Table 2: Templates (if present)
            if (ds.Tables.Count > 2 && ds.Tables[2].Rows.Count > 0)
            {
                templates = ds.Tables[2].Rows.Cast<DataRow>()
                    .Select(r => new Template
                    {
                        TemplateId   = Convert.ToInt32(r["TemplateId"]),
                        TemplateText = r["TText"].ToString()!,
                        EmailBcc     = r["EmailBCC"].ToString(),
                        EmailFrom    = r["EmailFrom"].ToString(),
                        CountryId    = Convert.ToInt32(r["CountryId"]),
                        CountryName  = r["COUNTRYNAME"].ToString(),
                        Id           = Convert.ToInt32(r["Id"]),
                        TemplateName = r["Template"].ToString()!
                    }).ToList();
            }
        }

        // Assign init-only properties via object initializer (allowed)
        var vm = new TemplateViewModel
        {
            TemplateTypes = types,
            Countries     = countries,
            Templates     = templates
        };

        return Json(new { tmvm = vm });
    }

    [HttpPost]
    public IActionResult UpdateTemplates([FromBody] Template t)
    {
        SqlParameter[] p =
        [
            new SqlParameter("@Id",       SqlDbType.Int)      { Value = t.Id },
            new SqlParameter("@CId",      SqlDbType.Int)      { Value = t.CountryId },
            new SqlParameter("@TId",      SqlDbType.Int)      { Value = t.TemplateId },
            new SqlParameter("@Text",     SqlDbType.NVarChar) { Value = t.TemplateText },
            new SqlParameter("@EmailFrom",SqlDbType.VarChar)  { Value = t.EmailFrom  ?? (object)DBNull.Value },
            new SqlParameter("@EmailBCC", SqlDbType.NVarChar) { Value = t.EmailBcc   ?? (object)DBNull.Value }
        ];

        var ds   = _db.ExecuteStoredProcDataSet("sp_SaveTemplates", p);
        var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new Template
        {
            TemplateId   = Convert.ToInt32(r["TemplateId"]),
            TemplateText = r["TText"].ToString()!,
            EmailBcc     = r["EmailBCC"].ToString(),
            EmailFrom    = r["EmailFrom"].ToString(),
            CountryId    = Convert.ToInt32(r["CountryId"]),
            CountryName  = r["COUNTRYNAME"].ToString(),
            Id           = Convert.ToInt32(r["Id"]),
            TemplateName = r["Template"].ToString()!
        }).ToList();

        return Json(new { Templates = list });
    }
}
