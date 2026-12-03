#!/usr/bin/env python3
"""Builds the PC / PF / PH (product cooler, down blast, penthouse) data files from the desktop program's SGSData.dat.

    python3 tools/build-pcd-data.py path/to/SGSData.dat

SGSData.dat is a .NET binary-serialized file (decoded by tools/sgsdata/nrbf.py). The tables used here:

    tbl_PCD_COIL_PERF_DATA   one row per coil x material x reheat x ESP x fan speed x fan HP (capacity is BTUH per degree F TD)
    tbl_PCD_ALLOW_COMBO      which refrigerant / feed / defrost / reheat / material combinations each coil may be ordered with
    tbl_COIL_PERF_FACTORS    capacity factors by suction temperature band, material, refrigerant type, feed and rows deep
    tbl_PCD_PRICE_TABLE_base list price per price model and defrost method
    tbl_PCD_PRICE_TABLE      option prices per price model, with the rules that hide an option

Files written next to the pages (one set per arrangement, so a page only loads the one it needs):
    pcd-ratings-pc.js  pcd-ratings-pf.js  pcd-ratings-ph.js
    pcd-pricing-pc.js  pcd-pricing-pf.js  pcd-pricing-ph.js
    pcd-capacity-factors.js
"""
import collections
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "sgsdata"))
import nrbf  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARRANGEMENTS = {"PCD": "PC", "PFD": "PF", "PHD": "PH"}
MATERIAL_CODES = {"ALUMINUM": "A", "STAINLESS_ST": "B", "COPPER": "C", "STEEL": "S"}
FAN_RPM = {"S": 870, "L": 1160, "H": 1750}
RD_COLUMNS = ["sng4RD", "sng6RD", "sng8RD", "sng10RD", "sng12RD"]


def load_tables(path):
    streams = nrbf.parse_all(pathlib.Path(path).read_bytes())
    tables = {}
    # The file is a revision string followed by (table name, table) pairs.
    for index in range(1, len(streams), 2):
        columns = {}
        for pair in streams[index + 1]["FieldData"]["KeyValuePairs"]:
            if pair is not None:
                columns[pair["key"]] = pair["value"]["_items"][:pair["value"]["_size"]]
        tables[streams[index]] = columns
    return tables


def number(text):
    if text == "":
        return None
    value = float(text)
    return int(value) if value.is_integer() else round(value, 4)


def dump(path, prefix, payload):
    text = prefix + json.dumps(payload, separators=(",", ":")) + ";\n"
    (ROOT / path).write_text(text, encoding="utf-8")
    print(f"  {path}: {len(text) / 1e6:.2f} MB")


def rows_of(columns):
    keys = list(columns)
    for index in range(len(columns[keys[0]])):
        yield {key: columns[key][index] for key in keys}


def build_ratings(tables, combo, arrangement):
    coil_columns = ["priceModel", "reheat", "tube", "material", "fans", "rowsDeep", "finsPerInch", "faceArea", "fanDiameterIn",
                    "lengthIn", "widthIn", "surfaceAreaSqFt", "coilVolumeFt3", "coilWeightLb", "edKw", "edlKw"]
    unit_columns = ["coil", "esp", "rpm", "hp", "cfm", "capacity", "heightIn"]
    coil_index = {}
    coils, units = [], []
    for row in rows_of(tables["tbl_PCD_COIL_PERF_DATA"]):
        if row["strMODEL_COMBO"] != combo:
            continue
        material = MATERIAL_CODES[row["strCOIL_MATL"]]
        price_model = f"{row['strMODEL']}{material}{row['intNB_FANS']}-{row['strMODEL_NB_Share']}"
        reheat = 1 if row["strReheat_Coil"] == "Yes" else 0
        key = (price_model, reheat)
        if key not in coil_index:
            coil_index[key] = len(coils)
            coils.append([
                price_model, reheat, row["strMODEL"][2], material, int(row["intNB_FANS"]), int(row["intCOIL_RD"]),
                int(row["intCOIL_FPI"]), number(row["sngCOIL_FA"]), int(row["strFAN_DIA"]), number(row["strDim_Length"]),
                number(row["strDim_Width"]), number(row["sngCOIL_AO"]), number(row["sngCOIL_VOL"]), number(row["sngCOIL_WT"]),
                number(row["sngED_KW"]), number(row["sngEDL_KW"])
            ])
        units.append([coil_index[key], number(row["strCOIL_ESP"].replace('"', "")), FAN_RPM[row["strRPM_Code"]],
                      number(row["strFAN_HP"]), number(row["strCOIL_CFM"]), number(row["intCAPACITY"]),
                      number(row["strDim_Height"])])

    # Allowed combinations: tube/model, material, refrigerant, cooling rows, reheat, feed, defrost type, minimum room temperature.
    allowed = set()
    for row in rows_of(tables["tbl_PCD_ALLOW_COMBO"]):
        if row["strMODEL_COMBO"] != combo:
            continue
        limit = row["intROOM_TEMP_LIMIT"] if row["strROOM_TEMP_DECISION"] == "MIN" else ""
        # For hot gas / hot brine-water reheat the old table counts the two reheat rows; the ratings give the cooling rows.
        rows_deep = int(row["intCOIL_RD"]) - (2 if row["strREHEAT_CODE"] in ("HGR", "HBR") else 0)
        allowed.add("|".join([row["strMODEL"], row["strCOIL_MATL_CODE"], row["strREFG_CODE"], str(rows_deep),
                              row["strREHEAT_CODE"], row["strREFG_FEED_CODE"], row["strDEFROST_TYPE"], limit]))
    payload = {"coilColumns": coil_columns, "coils": coils, "unitColumns": unit_columns, "units": units,
               "allowed": sorted(allowed)}
    return payload


def build_pricing(tables, combo):
    base_table, option_table = tables["tbl_PCD_PRICE_TABLE_base"], tables["tbl_PCD_PRICE_TABLE"]
    models = collections.OrderedDict()
    for row in rows_of(base_table):
        if row["strMODEL_COMBO"] != combo:
            continue
        entry = models.setdefault(row["strModel_Nb_Price"], {"base": {}, "options": {}})
        entry["base"][row["strDEFROST_CODE"]] = number(row["sngOPTION_Price"])

    definitions, definition_index = [], {}
    for row in rows_of(option_table):
        if row["strMODEL_COMBO"] != combo:
            continue
        # An option is "hidden" when its filter matches the unit configuration (see pcd-logic.js).
        definition = (int(row["SEQ"]), row["strOPTION_Code"], row["strOPTION_DESC"], row["strFilter_Method"],
                      row["strField_1"], row["strField_2"], row["strField_3"], row["strField_4"],
                      row["strField_Name"], row["strField_Value"])
        if definition not in definition_index:
            definition_index[definition] = len(definitions)
            seq, code, desc, method, f1, f2, f3, f4, name, value = definition
            definitions.append({"seq": seq, "code": code, "label": desc, "filter": [method, f1, f2, f3, f4],
                                "requires": [name, value] if name else None})
        price = number(row["sngOPTION_Price"])
        models[row["strModel_Nb_Price"]]["options"][definition_index[definition]] = price
    count = len(definitions)
    for entry in models.values():
        entry["options"] = [entry["options"].get(index) for index in range(count)]
    # Order options as the old program listed them.
    return {"optionDefinitions": definitions, "models": models}


def build_factors(tables):
    groups = collections.defaultdict(list)
    for row in rows_of(tables["tbl_COIL_PERF_FACTORS"]):
        if row["strMODEL_COMBO"] not in ARRANGEMENTS or row["strTABLE"] != "A":
            continue
        key = (row["strCOIL_MATL"], row["strREFG_TYPE"], row["strREFG_FEED_TYPE"])
        groups[(row["strMODEL_COMBO"], *key)].append(
            [int(row["intMIN_SST"]), int(row["intMAX_SST"]), *[number(row[column]) for column in RD_COLUMNS]])
    # The three arrangements share one factor table; keep one copy and say so if they ever differ.
    combined = {}
    for combo in ARRANGEMENTS:
        mine = {key[1:]: sorted(value) for key, value in groups.items() if key[0] == combo}
        if combo == "PCD":
            combined = mine
        elif mine != combined:
            raise SystemExit(f"{combo} capacity factors differ from PCD; the build needs one table per arrangement.")
    return {"rowDepths": [4, 6, 8, 10, 12],
            "bands": {"|".join(key): value for key, value in sorted(combined.items())}}


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    print("Decoding", sys.argv[1], "(about 20 seconds)")
    tables = load_tables(sys.argv[1])
    for combo, arrangement in ARRANGEMENTS.items():
        lower = arrangement.lower()
        ratings = build_ratings(tables, combo, arrangement)
        dump(f"pcd-ratings-{lower}.js",
             f'window.selectSgsPcdRatings = window.selectSgsPcdRatings || {{}};\nwindow.selectSgsPcdRatings.{arrangement} = ',
             ratings)
        pricing = build_pricing(tables, combo)
        priced = set(pricing["models"])
        missing = {coil[0] for coil in ratings["coils"]} - priced
        if missing:
            raise SystemExit(f"{arrangement}: {len(missing)} rated coils have no price, e.g. {sorted(missing)[:3]}")
        dump(f"pcd-pricing-{lower}.js",
             f'window.selectSgsPcdPricing = window.selectSgsPcdPricing || {{}};\nwindow.selectSgsPcdPricing.{arrangement} = ',
             pricing)
        print(f"  {arrangement}: {len(ratings['coils'])} coils, {len(ratings['units'])} rated units, "
              f"{len(pricing['models'])} price models, {len(pricing['optionDefinitions'])} option definitions")
    dump("pcd-capacity-factors.js", "window.selectSgsPcdCapacityFactors = ", build_factors(tables))


if __name__ == "__main__":
    main()
