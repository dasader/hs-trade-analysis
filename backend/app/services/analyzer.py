from collections import defaultdict
from app.services.risk_analyzer import calculate_supply_chain_risk


def _empty_export_control() -> dict:
    return {"is_controlled": False, "controls": [], "categories": [], "note": None}


def analyze_trade_data(
    rows: list[dict],
    country_groups,
    export_control_service=None,
    include_country_groups: bool = True,
) -> dict:
    """Analyze trade data rows and return structured result."""
    country_agg = defaultdict(lambda: {
        "export_amount": 0, "import_amount": 0,
        "export_weight": 0, "import_weight": 0,
    })
    year_agg = defaultdict(lambda: {"export": 0, "import": 0, "months": set()})
    month_agg = defaultdict(lambda: {"export": 0, "import": 0})
    by_hs: dict[str, list[dict]] = defaultdict(list)

    for row in rows:
        code = row["country_code"]
        country_agg[code]["export_amount"] += row["export_amount"]
        country_agg[code]["import_amount"] += row["import_amount"]
        country_agg[code]["export_weight"] += row["export_weight"]
        country_agg[code]["import_weight"] += row["import_weight"]
        country_agg[code]["name"] = row["country_name"]

        ym_parts = row["year_month"].split(".")
        year = int(ym_parts[0])
        month = int(ym_parts[1]) if len(ym_parts) > 1 else 0
        year_agg[year]["export"] += row["export_amount"]
        year_agg[year]["import"] += row["import_amount"]
        if month:
            year_agg[year]["months"].add(month)
            ym_key = f"{year}.{month:02d}"
            month_agg[ym_key]["export"] += row["export_amount"]
            month_agg[ym_key]["import"] += row["import_amount"]

        by_hs[row["hs_code"]].append(row)

    total_export = sum(c["export_amount"] for c in country_agg.values())
    total_import = sum(c["import_amount"] for c in country_agg.values())

    countries_sorted = sorted(
        country_agg.items(), key=lambda x: x[1]["import_amount"], reverse=True
    )

    countries = []
    cumulative = 0
    cumulative_90_count = 0
    found_90 = False

    for code, agg in countries_sorted:
        import_ratio = (agg["import_amount"] / total_import * 100) if total_import > 0 else 0
        cumulative += import_ratio
        countries.append({
            "code": code,
            "name": agg.get("name", code),
            "continent": country_groups.get_continent(code),
            "groups": country_groups.get_groups(code),
            "export_amount": agg["export_amount"],
            "import_amount": agg["import_amount"],
            "export_weight": agg["export_weight"],
            "import_weight": agg["import_weight"],
            "import_ratio": round(import_ratio, 2),
            "cumulative_ratio": round(cumulative, 2),
        })
        if not found_90 and cumulative >= 90.0:
            cumulative_90_count = len(countries)
            found_90 = True

    if not found_90:
        cumulative_90_count = len(countries)

    top5 = countries[:5]

    trend = sorted(
        [
            {
                "year": y,
                "export": d["export"],
                "import": d["import"],
                "month_count": len(d["months"]) if d["months"] else 12,
                "max_month": max(d["months"]) if d["months"] else 12,
            }
            for y, d in year_agg.items()
        ],
        key=lambda x: x["year"],
    )

    trend_monthly = sorted(
        [
            {
                "year_month": ym,
                "export": d["export"],
                "import": d["import"],
            }
            for ym, d in month_agg.items()
        ],
        key=lambda x: x["year_month"],
    )

    by_hs_code = {}
    hs_codes = sorted(by_hs.keys())
    if len(hs_codes) > 1:
        # Recurse for per-code drilldowns; export control is injected below from a
        # single shared lookup, and country_groups would only be discarded here.
        for hs_code in hs_codes:
            sub_result = analyze_trade_data(
                by_hs[hs_code], country_groups, include_country_groups=False
            )
            del sub_result["by_hs_code"]
            by_hs_code[hs_code] = sub_result

    # trend_monthly is already sorted by year_month, so reuse its import series.
    monthly_import_totals = [t["import"] for t in trend_monthly]

    supply_chain_risk = calculate_supply_chain_risk(countries, monthly_import_totals)

    ec_top = _empty_export_control()
    if export_control_service is not None and len(hs_codes) > 1:
        ec_results = [export_control_service.lookup(hs) for hs in hs_codes]
        ec_top = export_control_service.aggregate_results(ec_results).to_dict()
        for hs_code, ec in zip(hs_codes, ec_results):
            by_hs_code[hs_code]["export_control"] = ec.to_dict()
    elif export_control_service is not None and len(hs_codes) == 1:
        ec_top = export_control_service.lookup(hs_codes[0]).to_dict()

    result = {
        "summary": {
            "total_export": total_export,
            "total_import": total_import,
            "balance": total_export - total_import,
            "top5_countries": [
                {"code": c["code"], "name": c["name"], "continent": c["continent"],
                 "import_amount": c["import_amount"], "ratio": c["import_ratio"]}
                for c in top5
            ],
            "cumulative_90_count": cumulative_90_count,
            "supply_chain_risk": supply_chain_risk,
        },
        "trend": trend,
        "trend_monthly": trend_monthly,
        "countries": countries,
        "by_hs_code": by_hs_code,
        "export_control": ec_top,
    }
    if include_country_groups:
        result["country_groups"] = {
            "continents": country_groups.list_continents(),
            "blocs": country_groups.list_blocs(),
        }
    return result
