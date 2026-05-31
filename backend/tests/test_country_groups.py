import os
import pytest
from app.services.country_groups import CountryGroups

@pytest.fixture
def country_groups():
    csv_path = os.path.join(os.path.dirname(__file__), "..", "app", "data", "country_groups.csv")
    return CountryGroups(csv_path)

def test_load_returns_data(country_groups):
    assert len(country_groups.list_continents()) > 0

def test_get_continent_for_known_country(country_groups):
    continent = country_groups.get_continent("US")
    assert continent == "북미"

def test_get_continent_for_unknown_country(country_groups):
    continent = country_groups.get_continent("XX")
    assert continent == "기타"

def test_get_groups_for_country(country_groups):
    groups = country_groups.get_groups("KR")
    assert "아시아" in groups
    assert "OECD" in groups

def test_list_continents(country_groups):
    continents = country_groups.list_continents()
    assert "아시아" in continents
    assert "유럽" in continents
    assert "북미" in continents

def test_list_blocs(country_groups):
    blocs = country_groups.list_blocs()
    assert "EU" in blocs
    assert "OECD" in blocs
    assert "ASEAN" in blocs
    assert "APEC" in blocs

def test_get_countries_in_group(country_groups):
    asean = country_groups.get_countries_in_group("ASEAN")
    assert "VN" in asean
    assert "TH" in asean
    assert len(asean) == 10
