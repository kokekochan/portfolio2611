# R290 · Modell, keine Messung

[CoolProp 8.1.0](https://coolprop.org/fluid_properties/fluids/n-Propane.html) (HEOS, propane, default reference state, [MIT](https://github.com/CoolProp/CoolProp/blob/master/LICENSE)) runs at build time. The web module reads the compact [property table](../../assets/data/r290.json). No CoolProp runtime or remote request is needed. The 108 points cover every integer outdoor temperature from −20 to +15 °C, at each of 35, 45 and 55 °C supply. This is a simplified heating cycle. It does not predict the manufacturer's complete performance map.

## Method

The evaporating temperature is 7 K below ambient. Condensing is 5 K above water supply. Superheat is 5 K, subcooling 3 K, compressor isentropic efficiency 0.70. Pressure is absolute. All property queries use SI. JSON stores bar, °C, kJ/kg, kJ/(kg K) and vapor mass fraction. A null fraction means single phase. No pressure losses, part-load controls, auxiliary power, defrost or inverter losses are included.

1. Evaporator outlet is superheated vapor at the low saturation pressure. CoolProp gives h₁ and s₁ at (p₁, T₁).
2. At the high pressure, h₂ₛ follows from (p₂, s₁). Actual discharge is h₂ = h₁ + (h₂ₛ − h₁) / 0.70.
3. Condenser outlet is liquid 3 K below saturation. Heating delivered per unit mass is h₂ − h₃.
4. Adiabatic throttling gives h₄ = h₃ at p₁. CoolProp yields the two-phase fraction. Heat absorbed is h₁ − h₄.

Heating COP = (h₂ − h₃) / (h₂ − h₁). The ideal bound uses absolute saturation temperatures, Tcond / (Tcond − Tevap). The [tests](test_r290.py) check all 37 supplied property values, both manual COP ratings, data freshness, all 108 energy identities, phase boundaries, entropy, pressure, monotonicity and the ideal bound. The [report](../../docs/qa/r290.json) includes signed differences.

| EN 14511 point | Manual p. 48 | Model | Difference |
| --- | ---: | ---: | ---: |
| A7/W35 | 4.94 | 4.9140 | −0.53% |
| A2/W35 | 4.10 | 4.3393 | +5.84% |

The two reference checks support keeping 0.70. They cannot establish accuracy elsewhere. COP describes one operating point. SCOP is seasonal under EN 14825. JAZ uses measured annual quantities in an installed system.

## Scale and limits

Energy is normalized to 1 kWh input. Rates assume 1 kW input for comparison. The air example uses the maximum 2,300 m³/h (manual p. 47), dry air at 101,325 Pa, and CoolProp air density and heat capacity at each inlet temperature. ΔT = Q̇evap / (ρ cₚ V̇). A7/W35 gives 3.914 kW absorbed and a 4.83 K air drop **on this reference basis**. This is neither nominal capacity nor a measured air outlet temperature. Humidity, icing and changing fan speed can materially affect that value. A 5 K water spread is an example assumption.

## Diagram

The [SVG component](../../assets/js/pressure-enthalpy.js) uses linear specific enthalpy and logarithmic absolute pressure. Isotherms span −20 to 120 °C in 20 K steps. The saturation branches meet at the critical density and temperature. Intermediate compressor samples use the same efficiency at each pressure. The valve path is isenthalpic with a solved bubble point. In a two-phase segment temperature follows the saturation curve. The browser interpolates between samples by enthalpy on isobars and by log pressure elsewhere. The marker tracks process progress, independent of residence time. Endpoints use stored states exactly.

Run from `hochwald/` with the local QA server from [the modeling notes](../blender/README.md) for the browser step.

```sh
python3 -m pip install --target _work/env/physics CoolProp==8.1.0
export PYTHONPATH="$PWD/_work/env/physics"
python3 tools/physics/r290.py
python3 tools/physics/test_r290.py
python3 tools/qa/cycle.py
```

[QA harness](../qa/cycle.html) · [A7/W35 output](../../docs/qa/diagram.png) · [Browser check](../../docs/qa/chart.json). The harness is separate from the production site.
