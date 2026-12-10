---
layout: page
title: "A catalogue of fluid control"
extract: "Liquid and gas flows that move, control, pressurise, deliver, and cool."
permalink: /engineering-catalogue/
unlisted: true
sitemap: false
---

<link rel="stylesheet" href="/assets/css/catalogue.css">

Pumps, valves, nozzles, and heat exchangers all work by persuading a fluid to do something useful. On this page, we've collected 30 short simulations of real flow behaviours, in five categories: moving a fluid, controlling its flow, controlling its pressure, delivering it to a target, and using it to manage heat. Each category has three examples in a liquid and three in a gas.

Every simulation solves the equations of fluid motion, and we've checked each one against theory, an experimental correlation, or (where that isn't possible) the qualitative behaviour described in the literature. These checks are summarised below each simulation, with references if you'd like to read more.

Click on any of the images to start the simulation. To keep things running smoothly, only one simulation plays at a time, so starting another (or scrolling away) will stop the last one. To change the settings, open a simulation in VisualPDE and use the **Parameters** menu.

# Our picks

Here are the examples that we think are the most visually striking in each category, balancing impact against how clearly they show what the fluid is being made to do.

| | Liquid | Gas |
| --- | --- | --- |
| Fluid movement | [Pumped circulation loop](#catliqloop) <br> Continuous, readable motion round a circuit, with eddies at every bend. | [Coandă jet on a curved surface](#catgascoanda) <br> A striking, counter-intuitive 'steering' of air, with a clear physical explanation. |
| Flow control | [Throttling with a butterfly valve](#catliqbutterfly) <br> Shows control directly: a real valve throttling the flow as it turns. | [Gas accelerating through a nozzle](#catgasnozzle) <br> In the Density view, the gas visibly thins out as it accelerates, which only a compressible model can show. |
| Pressure control | [Water hammer from a fast-closing valve](#catliqwaterhammer) <br> A dramatic, well-known effect with an exact law behind it. | [Pressure pulse from a bursting disc](#catgasburstdisc) <br> Shock and vortex in a schlieren-style image: the most cinematic of the set. |
| Fluid delivery | [Dosing into a pipeline (jet in crossflow)](#catliqjetcrossflow) <br> Dosing into a line, with the injected stream visibly folded in. | [Air knife: an impinging jet](#catgasimpinging) <br> A clean strike-and-spread with rolling wall vortices, until the jet starts to flap. |
| Thermal management | [Cooling a hot pin-fin array](#catliqpinfins) <br> Glowing wakes make the movement of heat obvious at a glance. | [Steam rising and condensing into a visible plume](#catgassteam) <br> Visible condensation, with the clear gap above the vent that real steam shows. |

# Fluid movement

Getting a fluid to go where you want it: pumping, circulating, and steering.

## Liquids

### Pumped circulation loop {#catliqloop}

*Our pick for liquids in this category.*

<div class="catalogue-frame" data-preset="CatLiqLoop" data-title="Pumped circulation loop" tabindex="0" role="button" aria-label="Play Pumped circulation loop">
  <img src="/assets/images/catalogue/CatLiqLoop.webp" alt="Pumped circulation loop" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A body force in the lower leg acts as the pump. In each bend, the fast core is flung outwards and the flow separates from the inner wall, shedding eddies that mix the dye. These are the same secondary-flow and separation effects that cause losses in real pipe bends.

**How we checked it.** Doubling the pump force raises the circulation by a factor of 1.35 (flow ∝ F^0.43). That is close to the square-root law expected when the bends' losses, which grow as speed squared, dominate; laminar friction alone would double it.

**Further reading:** [Berger, Talbot & Yao (1983), Flow in curved pipes](https://doi.org/10.1146/annurev.fl.15.010183.002333); Idelchik, Handbook of Hydraulic Resistance (1994).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqLoop) and change the pump force F, viscosity ν, and dye fading λ in the **Parameters** menu. **Porting to the flow-language simulator:** needs a body-force pump region.

### Peristaltic pumping {#catliqperistaltic}

<div class="catalogue-frame" data-preset="CatLiqPeristaltic" data-title="Peristaltic pumping" tabindex="0" role="button" aria-label="Play Peristaltic pumping">
  <img src="/assets/images/catalogue/CatLiqPeristaltic.webp" alt="Peristaltic pumping" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

The channel walls move as a travelling wave, as in a peristaltic (hose) pump or the gut. Liquid trapped between constrictions is carried along with the wave, giving a net flow even though no pressure difference is applied.

**How we checked it.** The time-mean flow rate, averaged over three stations, is 0.99 of the classical result 3φ²/(2+φ²) × 2ca of Shapiro, Jaffrin & Weinberg (1969), even though that theory assumes slow flow and long waves. Individual stations give 0.90 to 1.05, as the averaging window is not a whole number of wave periods.

**Further reading:** [Shapiro, Jaffrin & Weinberg (1969)](https://doi.org/10.1017/S0022112069000899).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqPeristaltic) and change the wave speed, squeeze amplitude, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs moving walls.

### Stirred tank with an axial impeller {#catliqstirredtank}

<div class="catalogue-frame" data-preset="CatLiqStirredTank" data-title="Stirred tank with an axial impeller" tabindex="0" role="button" aria-label="Play Stirred tank with an axial impeller">
  <img src="/assets/images/catalogue/CatLiqStirredTank.webp" alt="Stirred tank with an axial impeller" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A side section through a baffled tank. The pitched-blade impeller is represented by a thin region of downward force that the liquid passes through (an 'actuator disc', a standard model in mixing simulations), so the blades are drawn but not solid. It drives the textbook axial-flow pattern: one large loop on each side of the shaft, running down the shaft, out along the base, up the walls, and back in towards the shaft, with small eddies in the corners. Dye fed at the surface is drawn into the loops and mixed.

**How we checked it.** Qualitative: the time-averaged flow forms a single loop on each side of the shaft (a ring round the shaft in 3D), the circulation pattern of a down-pumping axial impeller. Baffles (which stop the liquid simply swirling) are implied by the 2D section.

**Further reading:** [Paul, Atiemo-Obeng & Kresta, Handbook of Industrial Mixing (2004)](https://doi.org/10.1002/0471451452).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqStirredTank) and change the impeller force F, feed position, viscosity, and dye fading in the **Parameters** menu. **Porting to the flow-language simulator:** needs a body-force impeller region.

## Gases

### Coandă jet on a curved surface {#catgascoanda}

*Our pick for gases in this category.*

<div class="catalogue-frame" data-preset="CatGasCoanda" data-title="Coandă jet on a curved surface" tabindex="0" role="button" aria-label="Play Coandă jet on a curved surface">
  <img src="/assets/images/catalogue/CatGasCoanda.webp" alt="Coandă jet on a curved surface" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

The jet entrains the air between itself and the surface, dropping the pressure there and pulling the jet onto the wall. Curving with the wall needs a pressure difference across the jet of about J/R, where J is the jet's momentum flux and R the radius. Eventually the jet slows and separates.

**How we checked it.** Wall pressure just past the slot is −0.25, against −0.255 from the thin-jet estimate −J/(R + b/2) for the jet's momentum flux J. The suction then fades as the jet slows, until it separates.

**Further reading:** Newman (1961), The deflexion of plane jets by adjacent boundaries; [Coandă effect (Wikipedia)](https://en.wikipedia.org/wiki/Coand%C4%83_effect).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasCoanda) and change the jet speed U, viscosity, and dye fading in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

### Convection loop in a heated room {#catgasroomconvection}

<div class="catalogue-frame" data-preset="CatGasRoomConvection" data-title="Convection loop in a heated room" tabindex="0" role="button" aria-label="Play Convection loop in a heated room">
  <img src="/assets/images/catalogue/CatGasRoomConvection.webp" alt="Convection loop in a heated room" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Air warmed by the radiator rises (Boussinesq buoyancy), spreads along the ceiling, cools at the window, and sinks. The colour shows temperature. This is the natural-ventilation and convective-loop behaviour that sets comfort in real rooms.

**How we checked it.** Qualitative: rising plume over the heater, cold downdraught at the window, and a closed circulation, as in natural-ventilation studies.

**Further reading:** [Linden (1999), The fluid mechanics of natural ventilation](https://doi.org/10.1146/annurev.fluid.31.1.201).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasRoomConvection) and change the buoyancy β and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs heated and cooled regions (temperature).

### Air turning a duct corner {#catgasturningvanes}

<div class="catalogue-frame" data-preset="CatGasTurningVanes" data-title="Air turning a duct corner" tabindex="0" role="button" aria-label="Play Air turning a duct corner">
  <img src="/assets/images/catalogue/CatGasTurningVanes.webp" alt="Air turning a duct corner" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Without vanes the flow separates from the inner corner and a large recirculation zone chokes the outlet leg. With the vanes switched on (slider), each passage turns a slice of the flow gently, as in ventilation ductwork and wind-tunnel corners.

**How we checked it.** Without vanes the loss coefficient is K ≈ 1.2, in line with handbook values of about 1.1 to 1.3 for a sharp 90° elbow, with reversed flow over a quarter of the outlet. The vanes cut the reversed flow and even out the outlet. At this modest Reynolds number their extra wall friction means K isn't reduced, unlike in full-scale turbulent ducts.

**Further reading:** Idelchik, Handbook of Hydraulic Resistance (1994).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasTurningVanes) and change the vanes on/off, air speed U, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

# Flow control

Speeding up, slowing down, and throttling a flow.

## Liquids

### Throttling with a butterfly valve {#catliqbutterfly}

*Our pick for liquids in this category.*

<div class="catalogue-frame" data-preset="CatLiqButterfly" data-title="Throttling with a butterfly valve" tabindex="0" role="button" aria-label="Play Throttling with a butterfly valve">
  <img src="/assets/images/catalogue/CatLiqButterfly.webp" alt="Throttling with a butterfly valve" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

The valve disc rotates between open and nearly shut. As it closes, two jets squeeze past its edges and the wake behind it grows, so the valve dissipates more pressure and the flow falls. Flow is driven by a fixed pressure difference, as in a real line.

**How we checked it.** Qualitative: flow falls as the disc closes, with edge jets and a wake, as in measured butterfly-valve flows. Moving walls use the same scheme verified against flow between rotating cylinders (2.2% error).

**Further reading:** Idelchik, Handbook of Hydraulic Resistance (1994); [Butterfly valve (Wikipedia)](https://en.wikipedia.org/wiki/Butterfly_valve).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqButterfly) and change the driving pressure, maximum angle, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs moving walls (rotating disc).

### Acceleration through a Venturi {#catliqventuri}

<div class="catalogue-frame" data-preset="CatLiqVenturi" data-title="Acceleration through a Venturi" tabindex="0" role="button" aria-label="Play Acceleration through a Venturi">
  <img src="/assets/images/catalogue/CatLiqVenturi.webp" alt="Acceleration through a Venturi" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Mass conservation forces the flow to speed up in the throat, and Bernoulli's principle trades pressure for speed. The diffuser afterwards recovers much of the pressure, although at this Reynolds number its shear layers still roll up into small eddies. This is the basis of Venturi flow meters.

**How we checked it.** Centreline pressure drop to the throat is within 0.3% of Bernoulli's prediction from the measured speeds (1.4% on a grid twice as fine), and the flow rate is conserved to 0.2%. The diffuser recovers about 60% of the drop.

**Further reading:** [Venturi effect (Wikipedia)](https://en.wikipedia.org/wiki/Venturi_effect); ISO 5167-4 (Venturi tubes).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqVenturi) and change the flow speed U, viscosity, and dye fading in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

### Slowing down in a diffuser {#catliqdiffuser}

<div class="catalogue-frame" data-preset="CatLiqDiffuser" data-title="Slowing down in a diffuser" tabindex="0" role="button" aria-label="Play Slowing down in a diffuser">
  <img src="/assets/images/catalogue/CatLiqDiffuser.webp" alt="Slowing down in a diffuser" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A widening channel slows the flow and raises its pressure. The near-wall fluid has little momentum to push against that rise, so beyond a few degrees of wall angle it separates: the diffuser 'stalls'. Try the angle slider to cross the classic regimes of Kline and co-workers.

**How we checked it.** Reversed flow (time-averaged) goes from none at a 6° included angle, to up to 15% of the width at 20°, to a third of the width at 40°. That is the progression from unstalled to transitory to fully stalled flow in the classic diffuser maps.

**Further reading:** [Kline, Abbott & Fox (1959), Optimum design of straight-walled diffusers](https://doi.org/10.1115/1.4008462).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqDiffuser) and change the wall angle θ, flow speed, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

## Gases

### Gas accelerating through a nozzle {#catgasnozzle}

*Our pick for gases in this category.*

<div class="catalogue-frame" data-preset="CatGasNozzle" data-title="Gas accelerating through a nozzle" tabindex="0" role="button" aria-label="Play Gas accelerating through a nozzle">
  <img src="/assets/images/catalogue/CatGasNozzle.webp" alt="Gas accelerating through a nozzle" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

This uses our compressible gas model. As the gas speeds up its pressure, density, and temperature all fall together, following the isentropic relations. At the default pressure ratio the exit Mach number is about 0.7; it approaches 1 (choking) as the ratio nears 1.9.

**How we checked it.** Along the centreline the stagnation pressure stays constant to 0.3%, and density follows the isentropic law ρ ∝ p^(1/γ) to 0.1%, up to a Mach number of 0.69.

**Further reading:** [NASA Glenn: isentropic flow](https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html); Anderson, Modern Compressible Flow (2003).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasNozzle) and change the pressure ratio PR and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs a compressible solver.

### A free jet slowing and spreading {#catgasfreejet}

<div class="catalogue-frame" data-preset="CatGasFreeJet" data-title="A free jet slowing and spreading" tabindex="0" role="button" aria-label="Play A free jet slowing and spreading">
  <img src="/assets/images/catalogue/CatGasFreeJet.webp" alt="A free jet slowing and spreading" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Shear at the jet's edges rolls up into vortices that pull in surrounding air. The jet's momentum is shared with ever more fluid, so its centreline speed falls and it widens. Within about ten slot widths, the jet starts to flap from side to side, which spreads it much faster. A 2D jet sheds large, slow eddies that would linger and push it off course, so layers at the top and bottom of the box absorb them, standing in for the open surroundings of a real jet.

**How we checked it.** From 10 to 25 slot widths, the time-averaged centreline speed falls as x^−0.53, close to the x^−1/2 of a turbulent plane jet, with the flapping doing the mixing that turbulence does in a real jet. Over the same range, its time-averaged width grows by about a quarter, slower than the linear spreading of a fully turbulent jet. Closer to the nozzle, the speed falls faster still, as the flapping sets in.

**Further reading:** Pope, Turbulent Flows (2000), chapter 5 (the plane jet).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasFreeJet) and change the jet speed U, viscosity, and dye fading in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

### Air flow set by an opposed-blade damper {#catgasdamper}

<div class="catalogue-frame" data-preset="CatGasDamper" data-title="Air flow set by an opposed-blade damper" tabindex="0" role="button" aria-label="Play Air flow set by an opposed-blade damper">
  <img src="/assets/images/catalogue/CatGasDamper.webp" alt="Air flow set by an opposed-blade damper" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Opposed-blade dampers turn neighbouring blades in opposite directions, so the air leaves as several small jets rather than being deflected to one side. As the blades close, the jets narrow and the flow through the duct falls.

**How we checked it.** Qualitative: multiple edge jets and falling flow on closing, as described in ventilation design guides. Uses the moving-wall scheme verified on rotating cylinders.

**Further reading:** Idelchik, Handbook of Hydraulic Resistance (1994); [Damper (flow) (Wikipedia)](https://en.wikipedia.org/wiki/Damper_(flow)).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasDamper) and change the driving pressure, maximum angle, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs moving walls (rotating blades).

# Pressure control

Building, storing, and releasing pressure, and the waves that carry it.

## Liquids

### Water hammer from a fast-closing valve {#catliqwaterhammer}

*Our pick for liquids in this category.*

<div class="catalogue-frame" data-preset="CatLiqWaterHammer" data-title="Water hammer from a fast-closing valve" tabindex="0" role="button" aria-label="Play Water hammer from a fast-closing valve">
  <img src="/assets/images/catalogue/CatLiqWaterHammer.webp" alt="Water hammer from a fast-closing valve" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

The valve near the outlet shuts in a fraction of the wave travel time. The liquid's momentum is converted into a pressure surge, which travels upstream, reflects at the reservoir, and rings back and forth. The colour brightens with the pressure, and the wave speed c is scaled down so that you can watch it. The cycle repeats every 12 time units: the valve first shuts at t = 6, stays shut for three time units, then reopens and the flow builds up again.

**How we checked it.** The surge at the valve is 1.75 (in the model's units), against the Joukowsky value ρcΔu = 1.78 (2%). The wave runs upstream at about c − U and returns after the round-trip time 2L/c, as in classical water-hammer theory.

**Further reading:** [Ghidaoui et al. (2005), A review of water hammer theory and practice](https://doi.org/10.1115/1.1828050); Wylie & Streeter, Fluid Transients in Systems (1993).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqWaterHammer) and change the driving pressure, wave speed c, and closing time in the **Parameters** menu. **Porting to the flow-language simulator:** needs a slightly compressible (acoustic) solver.

### Pressure drop across an orifice plate {#catliqorifice}

<div class="catalogue-frame" data-preset="CatLiqOrifice" data-title="Pressure drop across an orifice plate" tabindex="0" role="button" aria-label="Play Pressure drop across an orifice plate">
  <img src="/assets/images/catalogue/CatLiqOrifice.webp" alt="Pressure drop across an orifice plate" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

The flow cannot turn the sharp edge, so the jet keeps contracting after the hole, to a 'vena contracta'. Downstream, the jet mixes out and much of the pressure drop is lost for good. This is how orifice meters and restrictors work.

**How we checked it.** The time-averaged jet contracts to about 0.7 of the hole width after the plate (0.73 on a grid twice as fine). Free-streamline theory gives 0.61 for an isolated slot, rising slightly with confinement. The real jet here also flaps, and instantaneous snapshots contract to 0.5 to 0.6.

**Further reading:** ISO 5167-2 (orifice plates); Batchelor, An Introduction to Fluid Dynamics (1967), free-streamline theory.

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqOrifice) and change the flow speed U, hole size d, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

### Smoothing pump pulses with an accumulator {#catliqaccumulator}

<div class="catalogue-frame" data-preset="CatLiqAccumulator" data-title="Smoothing pump pulses with an accumulator" tabindex="0" role="button" aria-label="Play Smoothing pump pulses with an accumulator">
  <img src="/assets/images/catalogue/CatLiqAccumulator.webp" alt="Smoothing pump pulses with an accumulator" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A positive-displacement pump delivers flow in half-sine pulses. The accumulator's gas cushion (the faintly shaded upper region, modelled as a very compressible zone) stores liquid when the pressure rises and releases it as it falls. Together with the inertia of the downstream line it forms a low-pass filter. Brightness shows local speed: the upstream pipe flashes, the downstream glows steadily.

**How we checked it.** With the soft cushion, the pulsation reaching the outlet falls to 23% (RMS) of that from the pump, and the mean flow is conserved to 2%. With a stiff cushion (cg = 12, so effectively no accumulator), the line's own acoustics amplify the pulsation by 1.4×, matching linear transmission-line theory's 1.1 to 1.7× for the main harmonics.

**Further reading:** Wylie & Streeter, Fluid Transients in Systems (1993); [Hydraulic accumulator (Wikipedia)](https://en.wikipedia.org/wiki/Hydraulic_accumulator).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqAccumulator) and change the cushion stiffness cg, pump speed U and period T, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs a slightly compressible (acoustic) solver.

## Gases

### Pressure pulse from a bursting disc {#catgasburstdisc}

*Our pick for gases in this category.*

<div class="catalogue-frame" data-preset="CatGasBurstDisc" data-title="Pressure pulse from a bursting disc" tabindex="0" role="button" aria-label="Play Pressure pulse from a bursting disc">
  <img src="/assets/images/catalogue/CatGasBurstDisc.webp" alt="Pressure pulse from a bursting disc" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

When the disc fails, a shock races out of the vent and spreads as a blast wave, followed by the gas jet with its starting vortex. After three time units the vent is closed and the vessel recharged, and the disc bursts again every six time units. The image shows density gradients, the quantity that schlieren and shadowgraph photography reveal. A weak shock is a sharp compression travelling slightly faster than sound.

**How we checked it.** The leading front travels at 1.09 times the sound speed. The pressure jump behind it implies 1.11 from the Rankine–Hugoniot shock relations (2% apart). The gas model itself reproduces the exact shock-tube (Riemann) solution to 0.1%.

**Further reading:** [Sod (1978), shock-tube test problems](https://doi.org/10.1016/0021-9991(78)90023-2); [Toro, Riemann Solvers and Numerical Methods for Fluid Dynamics (2009)](https://doi.org/10.1007/b79761).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasBurstDisc) and change the burst pressure PR in the **Parameters** menu. **Porting to the flow-language simulator:** needs a compressible solver.

### Compressing gas with a piston {#catgaspiston}

<div class="catalogue-frame" data-preset="CatGasPiston" data-title="Compressing gas with a piston" tabindex="0" role="button" aria-label="Play Compressing gas with a piston">
  <img src="/assets/images/catalogue/CatGasPiston.webp" alt="Compressing gas with a piston" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A piston compresses gas in a closed cylinder, as in a compressor or engine. The compression is fast enough that little heat escapes, so the gas follows the adiabatic law p ∝ ρ^γ, and its temperature rises by about 55% at full stroke. Colour shows temperature.

**How we checked it.** Through the compression stroke, log p against log ρ has slope 1.405 (adiabatic: γ = 1.4), and the peak temperature rise (×1.566) matches the adiabatic ρ^(γ−1) = ×1.556.

**Further reading:** Heywood, Internal Combustion Engine Fundamentals (1988); [NASA Glenn: isentropic flow](https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasPiston) and change the stroke period T and stroke length in the **Parameters** menu. **Porting to the flow-language simulator:** needs a compressible solver and moving walls.

### Venting a pressure vessel {#catgasblowdown}

<div class="catalogue-frame" data-preset="CatGasBlowdown" data-title="Venting a pressure vessel" tabindex="0" role="button" aria-label="Play Venting a pressure vessel">
  <img src="/assets/images/catalogue/CatGasBlowdown.webp" alt="Venting a pressure vessel" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

The vessel is charged to a higher pressure, then the outlet valve opens. A starting vortex leads the jet out, and the vessel pressure decays roughly exponentially. The gas left inside expands as it vents, so it cools (blowdown cooling), which is why vented cylinders frost up. The valve closes after five time units and the vessel is recharged, so the cycle repeats every eight time units.

**How we checked it.** The gas left in the vessel expands isentropically as it vents: log p against log ρ has slope 1.4005 (γ = 1.4). It ends about 15% colder than it started.

**Further reading:** Anderson, Modern Compressible Flow (2003); [Adiabatic process (Wikipedia)](https://en.wikipedia.org/wiki/Adiabatic_process).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasBlowdown) and change the charge pressure PR, valve opening time, and outlet width in the **Parameters** menu. **Porting to the flow-language simulator:** needs a compressible solver.

# Fluid delivery

Dosing, dispensing, and directing a fluid onto a target.

## Liquids

### Dosing into a pipeline (jet in crossflow) {#catliqjetcrossflow}

*Our pick for liquids in this category.*

<div class="catalogue-frame" data-preset="CatLiqJetCrossflow" data-title="Dosing into a pipeline (jet in crossflow)" tabindex="0" role="button" aria-label="Play Dosing into a pipeline (jet in crossflow)">
  <img src="/assets/images/catalogue/CatLiqJetCrossflow.webp" alt="Dosing into a pipeline (jet in crossflow)" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A side jet enters the main flow, is bent downstream by it, and sheds vortices from its edges that fold the dose into the stream. How far it penetrates depends on the ratio R of jet to pipe speed: try the slider.

**How we checked it.** Qualitative: jet bending and shear-layer roll-up, with penetration growing with R, as reviewed by Mahesh (2013).

**Further reading:** [Mahesh (2013), The interaction of jets with crossflow](https://doi.org/10.1146/annurev-fluid-120710-101115).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqJetCrossflow) and change the speed ratio R, pipe speed U, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs a second inlet.

### Dosing pulses that roll into vortices {#catliqvortexdose}

<div class="catalogue-frame" data-preset="CatLiqVortexDose" data-title="Dosing pulses that roll into vortices" tabindex="0" role="button" aria-label="Play Dosing pulses that roll into vortices">
  <img src="/assets/images/catalogue/CatLiqVortexDose.webp" alt="Dosing pulses that roll into vortices" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Short pulses from a slot roll up into vortex pairs (the 2D version of vortex rings) that travel on under their own power. Longer pulses cannot all fit into the vortex, which pinches off and leaves a trailing jet behind: try the pulse-length slider. In 3D the same pinch-off happens for strokes longer than about four diameters.

**How we checked it.** Qualitative: clean vortex pairs for short strokes and pinch-off with a trailing jet for long ones, as in the experiments of Gharib, Rambod & Shariff (1998).

**Further reading:** [Gharib, Rambod & Shariff (1998)](https://doi.org/10.1017/S0022112097008410).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqVortexDose) and change the pulse length Tp, period T, speed U, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs a time-varying inflow.

### Dispensing through a manifold {#catliqmanifold}

<div class="catalogue-frame" data-preset="CatLiqManifold" data-title="Dispensing through a manifold" tabindex="0" role="button" aria-label="Play Dispensing through a manifold">
  <img src="/assets/images/catalogue/CatLiqManifold.webp" alt="Dispensing through a manifold" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Liquid flows along the header and leaves through four outlets. How evenly it splits depends on the balance between the header's dynamic pressure and the outlets' resistance: narrow outlets give an even split, whereas wider ones favour the far end, where the decelerating flow recovers pressure.

**How we checked it.** With these narrow outlets the flow splits evenly to within ±5% (shares 0.25, 0.24, 0.25, 0.26), slightly favouring the far end. That is the expected behaviour when outlet resistance is large compared with the header's dynamic pressure.

**Further reading:** [Acrivos, Babcock & Pigford (1959), Flow distributions in manifolds](https://doi.org/10.1016/0009-2509(59)80030-0).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqManifold) and change the flow speed U, outlet width, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

## Gases

### Air knife: an impinging jet {#catgasimpinging}

*Our pick for gases in this category.*

<div class="catalogue-frame" data-preset="CatGasImpinging" data-title="Air knife: an impinging jet" tabindex="0" role="button" aria-label="Play Air knife: an impinging jet">
  <img src="/assets/images/catalogue/CatGasImpinging.webp" alt="Air knife: an impinging jet" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A slot jet hits a plate about six slot widths away, within its 'potential core', so it arrives at nearly full speed. It stops at the stagnation point, where the pressure peaks, then turns into two wall jets that roll up vortices as they go. Air knives use this to blow liquid off products. The box is closed at the top, as with a confined jet, and after the first few seconds the jet starts to flap, so that the point where it strikes wanders from side to side. Confined slot jets do this above a Reynolds number of about 600 (here it's about 1400).

**How we checked it.** The stagnation pressure on the plate is 0.89 of the jet's dynamic pressure at the nozzle, as expected for a plate within the jet's potential core (it would be 1 for a perfectly undisturbed core). The flapping matches Chiriac & Ortega (2002), whose confined slot jet became unsteady between Re = 585 and 610, with the jet buckling into a side-to-side flapping mode.

**Further reading:** [Zuckerman & Lior (2006), Jet impingement heat transfer](https://doi.org/10.1016/S0065-2717(06)39006-5); [Chiriac & Ortega (2002), Unsteady flow in a confined slot jet](https://doi.org/10.1016/S0017-9310(01)00224-1).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasImpinging) and change the jet speed U, viscosity, and dye fading in the **Parameters** menu. **Porting to the flow-language simulator:** straightforward, as only the geometry and inflow are needed.

### Synthetic jet (puffs of air) {#catgassyntheticjet}

<div class="catalogue-frame" data-preset="CatGasSyntheticJet" data-title="Synthetic jet (puffs of air)" tabindex="0" role="button" aria-label="Play Synthetic jet (puffs of air)">
  <img src="/assets/images/catalogue/CatGasSyntheticJet.webp" alt="Synthetic jet (puffs of air)" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

A diaphragm at the bottom of a cavity oscillates, so air is alternately pushed out of and sucked into the slot. The net flow is zero, but the puffs roll up into vortex pairs that escape before the suction stroke, building a jet. Below a threshold stroke, the vortices are sucked back in and no jet forms.

**How we checked it.** At the default stroke the formation parameter U₀/(ωd) is 1.1, just above the threshold of about 1 for slots found by Holman et al. (2005). Below it, the puffs are much weaker: the dye reaching six slot widths downstream falls from 0.21 to 0.03 as the parameter drops to 0.3. The threshold is not sharp here.

**Further reading:** [Glezer & Amitai (2002), Synthetic jets](https://doi.org/10.1146/annurev.fluid.34.090501.094913); [Holman et al. (2005), Formation criterion for synthetic jets](https://doi.org/10.2514/1.12033).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasSyntheticJet) and change the diaphragm speed Vd, period T, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs an oscillating inflow.

### Fan spray with settling droplets {#catgasspray}

<div class="catalogue-frame" data-preset="CatGasSpray" data-title="Fan spray with settling droplets" tabindex="0" role="button" aria-label="Play Fan spray with settling droplets">
  <img src="/assets/images/catalogue/CatGasSpray.webp" alt="Fan spray with settling droplets" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

An air-assisted fan spray in section. We treat the droplets as fine enough to follow the air (small Stokes number), settling slowly relative to it and adding weight to the mixture. Such fine sprays behave like a jet of heavy air: the fan leaves the nozzle at its set angle, but the air it entrains soon pulls it into a narrow column. Large drops would carry on in straight lines and keep the fan open. The streaks come from the uneven break-up at the nozzle, and the spray is briefly switched off every four time units, so each restart rolls up a mushroom-shaped starting vortex.

**How we checked it.** Qualitative and approximate: valid for fine droplets only, which follow the air like a single-phase jet. Large drops, which fly ballistically and hold the fan angle, need a separate droplet model.

**Further reading:** Lefebvre & McDonell, Atomization and Sprays (2017).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasSpray) and change the spray speed U, fan angle, settling speed, and pulse length in the **Parameters** menu. **Porting to the flow-language simulator:** needs a settling (drift) term for the dye.

# Thermal management

Moving heat with a flow: cooling, exchanging, and venting.

## Liquids

### Cooling a hot pin-fin array {#catliqpinfins}

*Our pick for liquids in this category.*

<div class="catalogue-frame" data-preset="CatLiqPinFins" data-title="Cooling a hot pin-fin array" tabindex="0" role="button" aria-label="Play Cooling a hot pin-fin array">
  <img src="/assets/images/catalogue/CatLiqPinFins.webp" alt="Cooling a hot pin-fin array" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Seven pins are held at a fixed hot temperature (as in a cold plate). Coolant flowing past picks up heat in thin boundary layers, which are shed into vortex wakes that mix the heat downstream. Staggering the pins makes each one sit in the disturbed wake of those upstream, which raises heat transfer.

**How we checked it.** Qualitative: thermal boundary layers and shed wakes, as in tube-bank heat transfer (Žukauskas 1972). The temperature model is verified via the heated-cylinder card.

**Further reading:** Žukauskas (1972), Heat transfer from tubes in crossflow; Bergman, Lavine, Incropera & DeWitt, Fundamentals of Heat and Mass Transfer.

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqPinFins) and change the flow speed U and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs heated bodies (temperature).

### Counterflow heat exchanger {#catliqheatexchanger}

<div class="catalogue-frame" data-preset="CatLiqHeatExchanger" data-title="Counterflow heat exchanger" tabindex="0" role="button" aria-label="Play Counterflow heat exchanger">
  <img src="/assets/images/catalogue/CatLiqHeatExchanger.webp" alt="Counterflow heat exchanger" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Hot liquid runs left to right and cold liquid right to left, separated by a conducting wall. In a long enough counterflow exchanger, the cold stream can leave hotter than the hot stream does, the main advantage of the arrangement. This section is shorter than that: on a scale from the cold inlet (0) to the hot inlet (1), the cold stream leaves at about 0.37 and the hot stream at about 0.63. The colour shows temperature. The properties are scaled (equivalent to a much longer exchanger) so that a useful amount of heat moves within the frame.

**How we checked it.** At steady state the hot stream's heat loss and the cold stream's heat gain agree to 4%. The temperature difference between the streams is constant to 2.5% along the exchanger, the signature of balanced counterflow; the section's effectiveness of 0.37 matches the balanced-counterflow result ε = NTU/(1 + NTU) for NTU = 0.6. Reaching ε above 0.5, where the cold outlet overtakes the hot outlet, would need NTU above 1: try raising the conductivity κ or lowering the flow speed U.

**Further reading:** Bergman, Lavine, Incropera & DeWitt, Fundamentals of Heat and Mass Transfer; [NTU method (Wikipedia)](https://en.wikipedia.org/wiki/NTU_method).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqHeatExchanger) and change the flow speed U, conductivity κ, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs conduction through solid walls.

### Immersion cooling of hot chips {#catliqimmersion}

<div class="catalogue-frame" data-preset="CatLiqImmersion" data-title="Immersion cooling of hot chips" tabindex="0" role="button" aria-label="Play Immersion cooling of hot chips">
  <img src="/assets/images/catalogue/CatLiqImmersion.webp" alt="Immersion cooling of hot chips" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Three components sit at the bottom of a tank, held hot. Warm liquid rises from each as a plume (Boussinesq buoyancy), is cooled under the lid, and sinks, setting up convection cells. This is single-phase immersion cooling, used for data-centre electronics.

**How we checked it.** Qualitative: plume formation and convective cells. The buoyancy and heating models are verified via the heated-cylinder card.

**Further reading:** Bergman, Lavine, Incropera & DeWitt, Fundamentals of Heat and Mass Transfer; [Immersion cooling (Wikipedia)](https://en.wikipedia.org/wiki/Immersion_cooling).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatLiqImmersion) and change the buoyancy β and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs heated and cooled regions (temperature).

## Gases

### Steam rising and condensing into a visible plume {#catgassteam}

*Our pick for gases in this category.*

<div class="catalogue-frame" data-preset="CatGasSteam" data-title="Steam rising and condensing into a visible plume" tabindex="0" role="button" aria-label="Play Steam rising and condensing into a visible plume">
  <img src="/assets/images/catalogue/CatGasSteam.webp" alt="Steam rising and condensing into a visible plume" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

We track the temperature, the water vapour, and the fog (tiny droplets of liquid water). Steam leaves the vent as clear vapour. As it mixes with the cool air, the mixture becomes supersaturated, because the amount of vapour that air can hold rises steeply with temperature, and the excess condenses into fog. The droplets take a moment to form, so the fog only appears a short way above the vent, leaving a clear gap. That's why the steam itself is invisible at the spout.

**How we checked it.** Qualitative: reproduces the clear gap above the vent and condensation on mixing (the 'mixing cloud' described by Bohren, 1987). The fog forms at a finite rate k_c, a simple stand-in for droplet growth, and the vapour leaves the vent just below saturation, so all of the condensation comes from mixing.

**Further reading:** Bohren, Clouds in a Glass of Beer (1987); Bohren & Albrecht, Atmospheric Thermodynamics (1998).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasSteam) and change the vent speed V, ambient humidity, buoyancy, and condensation rate k_c in the **Parameters** menu. A faster condensation rate shrinks the clear gap. **Porting to the flow-language simulator:** needs vapour and fog fields and a saturation threshold.

### Plume from a hot cylinder {#catgasheatedcylinder}

<div class="catalogue-frame" data-preset="CatGasHeatedCylinder" data-title="Plume from a hot cylinder" tabindex="0" role="button" aria-label="Play Plume from a hot cylinder">
  <img src="/assets/images/catalogue/CatGasHeatedCylinder.webp" alt="Plume from a hot cylinder" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Air touching the hot cylinder warms, becomes buoyant, and rises as a thin boundary layer that leaves the top as a plume. Real rooms are never perfectly still, so a weak, slowly oscillating draught (slider) makes the plume sway.

**How we checked it.** The Nusselt number (with the draught off) is 0.66 of the Churchill–Chu correlation, rising to 0.76 on a grid twice as fine. The plume's shape is right, but the thin thermal boundary layer is under-resolved, so heat transfer is underestimated.

**Further reading:** [Churchill & Chu (1975)](https://doi.org/10.1016/0017-9310(75)90222-7).

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasHeatedCylinder) and change the buoyancy β, draught strength, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs a heated body (temperature).

### Fan cooling of hot components {#catgaselectronics}

<div class="catalogue-frame" data-preset="CatGasElectronics" data-title="Fan cooling of hot components" tabindex="0" role="button" aria-label="Play Fan cooling of hot components">
  <img src="/assets/images/catalogue/CatGasElectronics.webp" alt="Fan cooling of hot components" loading="lazy" width="640" height="423">
  <span class="catalogue-play"><i class="fa-solid fa-play"></i></span>
</div>

Each component dissipates the same power, conducts it to its surface, and loses it to the air. Its temperature settles where the two balance. Warm air recirculating in the gaps between components shelters them from the cool stream, so the first two run hotter than the last, which has open air behind it.

**How we checked it.** At steady state, 88% of the dissipated power leaves with the air (the rest conducts away through the board). The components settle at 1.10, 1.09, and 0.94 in temperature units: the sheltered first two run 15% hotter than the last.

**Further reading:** Bergman, Lavine, Incropera & DeWitt, Fundamentals of Heat and Mass Transfer.

**Things to try:** open the [simulation in VisualPDE](/sim/?preset=CatGasElectronics) and change the air speed U, power Q, and viscosity in the **Parameters** menu. **Porting to the flow-language simulator:** needs conducting, heat-generating solids.


# How the simulations work

All of the simulations are 2D, so they show a slice through each device. We're aiming to capture the right behaviour, and the right trends as you change the parameters, rather than to produce precise engineering values. Where we've had to scale a property so that an effect fits on the screen, we say so.

* **Liquids, and gases at low speeds,** obey the incompressible Navier–Stokes equations. As in our [flows in pipes and devices](/fluids/engineering_flows), we solve these in an 'entropically damped' form [(Clausen, 2013)](https://doi.org/10.1103/PhysRevE.87.013309), in which pressure travels as fast waves. For water hammer and the accumulator, these waves are the physics: their speed is the (scaled-down) speed of sound in the liquid.
* **Walls and moving parts** are regions of very high resistance, known as Brinkman penalisation [(Angot, Bruneau & Fabrie, 1999)](https://doi.org/10.1007/s002110050401). Valves, pistons, and pumps move by giving these regions a velocity.
* **Heat** is carried by the flow and conducts through the fluid (and through solid walls, where we say so). Warm fluid rises through a buoyancy force, using the [Boussinesq approximation](https://en.wikipedia.org/wiki/Boussinesq_approximation_(buoyancy)).
* **Compressible gases** (in the nozzle, piston, blowdown, and burst disc) are modelled as an ideal gas with $\gamma = 1.4$, and we solve for its density, velocity, and pressure. This captures expansion, heating on compression, sound, and weak shocks.
* **The colour** shows a dye (or the temperature) carried by the flow. Each simulation's **Views** menu also shows the walls and the vorticity, and most also show the speed and the pressure. The compressible gases show the density, temperature, Mach number, and pressure instead of the speed, and the steam plume shows its temperature and water vapour.

Before building the devices, we checked each of these ingredients against an exact result.

| Ingredient | Test | Result |
| --- | --- | --- |
| Gas model: sound | Speed of a weak acoustic pulse | 2.031 vs 2.043 (0.6%) |
| Gas model: shocks | Weak shock tube vs exact Riemann solution | p* and u* to 0.1%; shock within one grid cell |
| Moving walls | Flow between rotating cylinders (circular Couette flow) | 2.2% error |
| Pressure waves | Water hammer surge vs Joukowsky ρcΔu | 1.006 vs 1.03 (3%) |

We then checked each device on its own, as described above. We repeated three of these checks on a grid twice as fine. The Venturi and orifice results changed by 2%, whilst the heat transfer from the heated cylinder rose by 15%, showing that its thin boundary layer isn't fully resolved. We also ran every simulation with each of its parameters at the ends of their ranges, and none became unstable.

That said, please take these simulations with a healthy pinch of salt. As with our other [flow simulations](/fluids/engineering_flows), 2D flows look smoother and more organised than real turbulent ones, and our Reynolds numbers are moderate. What they do capture faithfully are the mechanisms: jets, separation, waves, compression, and the transport of heat.

<script src="/assets/js/catalogue.js" defer></script>
