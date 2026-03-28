from app.services.risk_analyzer import calculate_supply_chain_risk


def _make_countries(ratios: list[float], continents: list[str] | None = None):
    """Helper: build country list from import ratios."""
    if continents is None:
        continents = ["아시아"] * len(ratios)
    result = []
    for i, (ratio, continent) in enumerate(zip(ratios, continents)):
        result.append({
            "code": f"C{i:02d}",
            "name": f"Country{i}",
            "continent": continent,
            "import_ratio": ratio,
            "import_amount": ratio * 1000,
        })
    return result


class TestHHI:
    def test_single_country_max(self):
        countries = _make_countries([100.0])
        risk = calculate_supply_chain_risk(countries, [1000])
        assert risk["indicators"]["hhi"]["value"] == 10000.0
        assert risk["indicators"]["hhi"]["grade"] == "위험"

    def test_equal_distribution(self):
        countries = _make_countries([10.0] * 10)
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["hhi"]["value"] == 1000.0
        assert risk["indicators"]["hhi"]["grade"] == "안전"

    def test_moderate_concentration(self):
        countries = _make_countries([40.0, 30.0, 15.0, 10.0, 5.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        # HHI = 40^2 + 30^2 + 15^2 + 10^2 + 5^2 = 1600+900+225+100+25 = 2850
        assert risk["indicators"]["hhi"]["value"] == 2850.0
        assert risk["indicators"]["hhi"]["grade"] == "위험"


class TestTop1Dependency:
    def test_high_dependency(self):
        countries = _make_countries([65.0, 20.0, 15.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["top1_dependency"]["value"] == 65.0
        assert risk["indicators"]["top1_dependency"]["grade"] == "위험"
        assert risk["indicators"]["top1_dependency"]["country_name"] == "Country0"

    def test_low_dependency(self):
        countries = _make_countries([15.0, 14.0, 13.0, 12.0, 11.0, 10.0, 9.0, 8.0, 8.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["top1_dependency"]["value"] == 15.0
        assert risk["indicators"]["top1_dependency"]["grade"] == "안전"


class TestVolatility:
    def test_zero_volatility(self):
        monthly_imports = [1000] * 12
        countries = _make_countries([50.0, 50.0])
        risk = calculate_supply_chain_risk(countries, monthly_imports)
        assert risk["indicators"]["volatility"]["value"] == 0.0
        assert risk["indicators"]["volatility"]["grade"] == "안전"

    def test_high_volatility(self):
        monthly_imports = [100, 5000, 200, 4000, 300, 3500, 150, 4500, 250, 3000, 100, 5000]
        countries = _make_countries([50.0, 50.0])
        risk = calculate_supply_chain_risk(countries, monthly_imports)
        assert risk["indicators"]["volatility"]["value"] > 0.5
        assert risk["indicators"]["volatility"]["grade"] == "위험"

    def test_single_month(self):
        """With only 1 month of data, CV should be 0 (not enough data)."""
        countries = _make_countries([100.0])
        risk = calculate_supply_chain_risk(countries, [5000])
        assert risk["indicators"]["volatility"]["value"] == 0.0
        assert risk["indicators"]["volatility"]["grade"] == "안전"


class TestDiversity:
    def test_high_diversity(self):
        ratios = [6.0] * 16 + [4.0]  # 17 countries
        continents = ["아시아"] * 4 + ["유럽"] * 4 + ["북미"] * 4 + ["남미"] * 4 + ["아프리카"]
        countries = _make_countries(ratios, continents)
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["diversity"]["grade"] == "안전"

    def test_low_diversity(self):
        countries = _make_countries([60.0, 30.0, 10.0], ["아시아", "아시아", "아시아"])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert risk["indicators"]["diversity"]["grade"] == "위험"


class TestOverall:
    def test_overall_score_range(self):
        countries = _make_countries([50.0, 30.0, 20.0])
        risk = calculate_supply_chain_risk(countries, [1000] * 12)
        assert 0 <= risk["overall_score"] <= 100
        assert risk["overall_grade"] in ("안전", "양호", "주의", "위험")

    def test_empty_countries(self):
        risk = calculate_supply_chain_risk([], [])
        assert risk["overall_score"] == 0
        assert risk["overall_grade"] == "안전"
