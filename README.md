# Aimshift

Aimshift compares Apex Legends controller presets with custom Advanced Look Controls (ALC). Start with a standard sensitivity, adjust individual sliders, and see how your base speed, stick response, and full-stick acceleration change.

## Run locally

Open `index.html` in a browser. The calculator runs entirely in the browser and has no build step or runtime dependencies. It does not read or change Apex files.

## Try 4–3.1

1. Select hipfire **4**, ADS **3**, **Classic**, and **Small** deadzone. Click **Load preset**.
2. Press **+** next to ADS once. The reference stays at 4–3. ADS yaw moves from 110 to 114 and pitch from 75 to 75.5. Both extra speeds drop from 30 to 27.
3. Adjust any slider or enter a number. Click the difference beside a setting to restore that value. **Reset changes** restores the entire reference.
4. Switch between yaw and pitch, then compare **Stick input** and **Full-stick ramp**. Use **Copy settings** for a text summary.

Changing the reference menus alone keeps your custom settings intact so you can compare them with a different preset.

## How the estimates work

- Fractional sensitivities interpolate between adjacent preset values. When only one endpoint has extra speed, the model preserves its ramp timing while the extra speed fades to zero.
- The reverse match minimizes the sum of squared relative yaw and pitch errors across all neighboring base-speed pairs. Each error uses the custom speed as its divisor, with a minimum divisor of 1. Presets 7 and 8 share the same base speeds.
- The response graph rescales stick travel between the inner deadzone and outer threshold. At curve settings 0, 10, 20, and 30 it uses linear, quadratic, cubic, and fourth-power responses. Intermediate settings blend neighboring outputs.
- The full-stick graph adds extra speed after a delay. Deadzone presets of 0%, 15%, and 30%, the 2% outer threshold, and the timing scale are model assumptions.

The base-speed estimate excludes curve and acceleration effects. The graphs show those separately. Apex may round decimal values. Aim assist, optics, FOV, diagonal movement, and hardware variation are outside this model.

## Development

| File | Purpose |
| --- | --- |
| `index.html` | Calculator layout and guide |
| `style.css` | Responsive layout and theme |
| `model.js` | Presets, interpolation, reverse matching, and response functions |
| `app.js` | Slider interactions, graph rendering, and copying settings |
| `tests/model.test.cjs` | Model tests using Node's built-in test runner |

Run the tests with Node.js 18 or later.

```sh
node --test tests/model.test.cjs
```

These tests check mathematical consistency. In-game accuracy still needs independent testing.

## References

The preset values and ramp points come from [community-extracted game tables](https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/). The defaults and curve model draw on a [sample PC profile](https://github.com/240hz/ApexConfigs/blob/master/profile.cfg) and [community analysis of controller input](https://note.com/legit_raven3477/n/n0ca81affc718).

Aimshift is an independent community tool and is not affiliated with EA or Respawn.
