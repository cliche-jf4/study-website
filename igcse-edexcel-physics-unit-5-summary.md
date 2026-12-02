# Edexcel IGCSE Physics — Unit 5: Solids, Liquids & Gases (Complete Detailed Summary)

---

## Master Formula, Constant & Unit Sheet

| Topic | Equation | Symbols & SI Units | Key Conditions / Notes |
|---|---|---|---|
| **Density** | $$\rho = \frac{m}{V}$$ | $\rho$ = density ($\text{kg/m}^3$), $m$ = mass ($\text{kg}$), $V$ = volume ($\text{m}^3$) | Also commonly $\text{g/cm}^3$; $1\text{ g/cm}^3 = 1000\text{ kg/m}^3$ |
| **Pressure in Solids** | $$p = \frac{F}{A}$$ | $p$ = pressure ($\text{Pa}$ or $\text{N/m}^2$), $F$ = force ($\text{N}$), $A$ = contact area ($\text{m}^2$) | $1\text{ Pa} = 1\text{ N/m}^2$; $1\text{ kPa} = 1000\text{ Pa}$ |
| **Pressure Difference in Liquids** | $$p = h \rho g$$ | $p$ = pressure ($\text{Pa}$), $h$ = depth/height ($\text{m}$), $\rho$ = liquid density ($\text{kg/m}^3$), $g$ = gravitational field strength ($10\text{ N/kg}$) | Used for depth in fluids, manometers, and barometers |
| **Manometer (Closed Vacuum Arm)** | $$P_{\text{gas}} = h \rho g$$ | $h$ = vertical height difference between liquid surfaces ($\text{m}$) | Closed arm contains a vacuum ($P = 0$) |
| **Manometer (Open Arm)** | $$P_{\text{gas}} = P_{\text{atm}} \pm h \rho g$$ | $+$ if gas pushes its arm lower ($P_{\text{gas}} > P_{\text{atm}}$); $-$ if atmosphere pushes its arm lower ($P_{\text{gas}} < P_{\text{atm}}$) | Standard $P_{\text{atm}} \approx 100{,}000\text{ Pa} = 100\text{ kPa}$ |
| **Barometer (with trapped gas)** | $$P_{\text{total}} = P_{\text{trapped gas}} + h \rho g$$ | Ideal mercury barometer has $P_{\text{trapped gas}} = 0$ (vacuum) $\Rightarrow P_{\text{atm}} = h\rho g$ | Always subtract trapped gas pressure before solving for $h$ |
| **Temperature Conversion** | $$T(\text{K}) = \theta(^\circ\text{C}) + 273$$ $$\theta(^\circ\text{C}) = T(\text{K}) - 273$$ | $T$ = absolute temperature ($\text{K}$), $\theta$ = Celsius temperature ($^\circ\text{C}$) | **Mandatory** for all gas-law calculations; $0\text{ K} = -273\ ^\circ\text{C}$ (absolute zero) |
| **Boyle's Law** | $$P_1 V_1 = P_2 V_2$$ | $P \propto \frac{1}{V}$ ($PV = \text{constant}$) | Constant **temperature** & fixed mass; any consistent units of $P$ and $V$ work |
| **Charles's Law** | $$\frac{V_1}{T_1} = \frac{V_2}{T_2}$$ | $V \propto T$ ($\frac{V}{T} = \text{constant}$) | Constant **pressure** & fixed mass; $T$ **must** be in **Kelvin** |
| **Pressure Law** | $$\frac{P_1}{T_1} = \frac{P_2}{T_2}$$ | $P \propto T$ ($\frac{P}{T} = \text{constant}$) | Constant **volume** & fixed mass; $T$ **must** be in **Kelvin** |
| **Kinetic Energy & Temperature** | $$\text{Average } E_k \propto T\ (\text{in K})$$ | $E_k$ = average molecular kinetic energy ($\text{J}$) | Straight line through the origin **only** when $T$ is in Kelvin |

---

## 1. Density & Measuring Density

### 1.1 Definition and Material Property
- **Definition:** Density is the **mass per unit volume** of a substance:
  $$\rho = \frac{m}{V}$$
- **SI unit:** kilograms per cubic metre ($\text{kg/m}^3$).
- **Intrinsic property of a material:** For a specific pure material, **its density remains the same regardless of its shape or size**.
  - *Example:* Three pieces of **iron** — Sample 1 (large cuboid), Sample 2 (smaller cuboid), and Sample 3 (sphere) — all have the **exact same density** because they are made of the same material (changing volume changes mass proportionally, keeping $\frac{m}{V}$ constant).

### 1.2 Core Practical: Determining the Density of an Irregular Solid
Because an irregular object has no simple geometric formula for volume, its volume is found by **water displacement**:

1. Measure the **mass ($m$)** of the dry irregular object using an **electronic balance**.
2. Pour some water into a **calibrated measuring cylinder** (enough to completely submerge the object later without overflowing).
3. Record the **initial volume of water ($V_1$)**.
4. Tie the irregular object to a **light string** and gently immerse it completely in the water.
5. Record the **new volume ($V_2$)**.
6. Calculate the **change in volume**:
   $$V_{\text{object}} = \Delta V = V_2 - V_1$$
   *(The increase in water level equals the volume of the submerged irregular object.)*
7. Calculate density using:
   $$\rho = \frac{m}{V}$$

#### Mandatory Precautions
| Precaution | Why It Is Needed |
|---|---|
| **Wear safety goggles** | Protects eyes from accidental water splashes or dropped objects/glassware. |
| **Take readings at eye level** | Avoids **parallax error** (read at the bottom of the curved meniscus). |
| **Immerse the object slowly using a light string** | Prevents water from splashing or spilling out (which would make $V_2$ too low and $\rho$ falsely high), and a thin string adds negligible volume. |

*(Quick note for regular solids: measure length, width, and height with a ruler/vernier calliper, compute $V = l \times w \times h$, measure $m$ on an electronic balance, and apply $\rho = m/V$.)*

---

## 2. Pressure in Solids, Liquids & the Atmosphere

### 2.1 Pressure in Solids
- **Definition:** Pressure is the **force acting per unit area** (perpendicular to the surface):
  $$p = \frac{F}{A}$$
- **SI unit:** **pascal ($\text{Pa}$)**, equivalent to **newton per square metre ($\text{N/m}^2$)**.
- For a **constant force** (such as the constant weight of an object), pressure is **inversely proportional to contact area** ($p \propto \frac{1}{A}$):
  - **Smaller contact area $\rightarrow$ larger pressure.**
  - **Larger contact area $\rightarrow$ smaller pressure.**

#### Two Conceptual Examples
1. **Same Rectangular Block in Two Orientations:**
   - **Position 1 (lying flat on its broad face):** Large contact area $\rightarrow$ **smaller pressure**.
   - **Position 2 (standing upright on its narrow end):** Small contact area $\rightarrow$ **greater pressure**.
   - *Key exam phrasing:* In both positions, the **force remains the same** because the **weight of the block remains the same**; Position 2 produces greater pressure solely because the contact area $A$ is smaller in $p = F/A$.
2. **Same Coins Stacked vs. Spread Out:**
   - **Position 1 (stacked in one vertical pile):** Small total contact area $\rightarrow$ **greater pressure**.
   - **Position 2 (spread out across the table):** Larger total contact area $\rightarrow$ **smaller pressure**.
   - *Key exam phrasing:* The total **force remains the same** because total **weight remains the same**; spreading the coins out increases $A$, so by $p = F/A$, pressure decreases.

### 2.2 Pressure in Liquids
- Pressure at depth $h$ below the free surface of a liquid is given by:
  $$p = h \rho g$$
  where:
  - $p$ = pressure due to the liquid ($\text{Pa}$)
  - $h$ = vertical depth measured downward from the liquid surface ($\text{m}$)
  - $\rho$ = density of the liquid ($\text{kg/m}^3$)
  - $g$ = gravitational field strength ($10\text{ N/kg}$ on Earth in Edexcel IGCSE)
- Provided $\rho$ and $g$ are constant, liquid pressure depends **only on vertical depth $h$** (it does *not* depend on the shape or width of the container).

#### Experiment: Relationship Between Pressure and Depth (Spouting Cylinder)
- **Setup:** Take a tall vertical cylinder and drill **three holes of the same size** at **equal vertical intervals** down the side. Plug the holes with corks, fill the cylinder with water, and **remove all three corks at the same time**.
- **Observation:**
  - Water from the **top hole** exits slowly and lands closest to the base.
  - Water from the **middle hole** exits faster and lands further out.
  - Water from the **bottom hole** shoots out with the **greatest speed** and travels the **furthest horizontally**.
- **Conclusion:** Water at the bottom hole is at the **greatest depth**, so it exerts the **greatest pressure** ($p = h\rho g$), pushing water out at the highest speed.

#### Four Core Properties of Pressure in Liquids & Atmospheric Pressure
1. **Increases with depth:** Deeper down, there is a taller (heavier) column of liquid above, so $p = h\rho g$ increases.
2. **Constant at any given horizontal depth:** Points $X$, $Y$, and $Z$ at the same horizontal level inside a connected liquid all experience the **exact same pressure** because they share the same depth $h$.
3. **Acts equally in all directions:** At any submerged point in a liquid, pressure pushes inward equally from every direction (up, down, sideways, diagonally).
4. **Atmospheric pressure:**
   - Exerted on all objects (including our bodies) by the weight of the Earth's atmosphere.
   - Approximate sea-level value: **$100{,}000\text{ Pa}$** or **$100\text{ kPa}$**.
   - **Why we don't feel crushed by it:** Our internal **blood pressure** (and internal fluid pressures) **balances out** the external atmospheric pressure.

---

## 3. Manometers & Barometers (with Worked Past-Paper Solutions)

### 3.1 The Manometer
- **Function:** Measures the **pressure acting on a column of fluid** (specifically measuring the pressure of a gas supply or the pressure difference between a gas and the atmosphere).
- **Construction:** A **U-shaped glass tube** partially filled with a liquid (such as mercury or water).
- **Principle:** A **pressure difference** between the two straight arms pushes the liquid lower in the higher-pressure arm and higher in the lower-pressure arm until the liquid height difference $h$ balances the pressure difference:
  $$\Delta p = h \rho g$$

#### All Four Manometer Cases
| Configuration | Right Arm End | Liquid Levels | Governing Equation |
|---|---|---|---|
| **Equal pressure** *(before connecting gas tap)* | Open to atmosphere ($P_{\text{atm}}$) | Both arms at the **same height** ($h = 0$) | $$P_{\text{gas}} = P_{\text{atm}}$$ |
| **Closed-end manometer** | Sealed with **vacuum** ($P = 0$) | Right (vacuum) arm is higher by $h$ | $$P_{\text{gas}} = h \rho g$$ |
| **Open-end ($P_{\text{gas}} < P_{\text{atm}}$)** | Open to atmosphere ($P_{\text{atm}}$) | Left (gas) arm is **higher** by $h$ (atmosphere pushes harder) | $$P_{\text{gas}} = P_{\text{atm}} - h \rho g$$ |
| **Open-end ($P_{\text{gas}} > P_{\text{atm}}$)** | Open to atmosphere ($P_{\text{atm}}$) | Right (open) arm is **higher** by $h$ (gas pushes harder) | $$P_{\text{gas}} = P_{\text{atm}} + h \rho g$$ |

> **Easy Memory Rule:** Draw a horizontal line through the **lower** of the two liquid surfaces. By Property 2 of liquid pressure, the total pressure on the left side of that line **must equal** the total pressure on the right side!

#### Worked Mathematical Example 1 — May 2023 Paper 1, Question 9
> **Problem:** When a gas tap is connected to a manometer, the liquid moves due to the additional pressure of the gas. The height difference between the two surfaces is $0.094\text{ m}$. Calculate the pressure difference between the gas from the gas tap and the atmosphere. *[Liquid density $= 14{,}000\text{ kg/m}^3$]*

**Step-by-step Solution:**
1. **List known values:**
   - $h = 0.094\text{ m}$
   - $\rho = 14{,}000\text{ kg/m}^3$
   - $g = 10\text{ N/kg}$ *(Edexcel IGCSE standard value)*
2. **State the formula:**
   $$\Delta p = h \rho g$$
3. **Substitute and evaluate:**
   $$\Delta p = 0.094 \times 14{,}000 \times 10 = 13{,}160\text{ Pa}$$
4. **Final Answer:** **$13{,}160\text{ Pa}$** (or **$13.2\text{ kPa}$** / **$1.3 \times 10^4\text{ Pa}$** to 2 s.f.).

---

### 3.2 The Barometer
- **Function:** Measures **atmospheric pressure** and tracks **changes in atmospheric pressure over time**.
- **Weather Prediction:**
  - Pressure differences across regions appear on weather forecast maps as patterns of **isobars** (lines connecting areas of equal atmospheric pressure).
  - Combined with **wind readings**, barometric pressure changes allow reasonably accurate weather predictions.
- **Construction of a Traditional Mercury Barometer:**
  - A **long glass tube** (sealed at the top) is filled with **mercury** and inverted into an **open reservoir** of mercury at the bottom.
  - The empty space above the mercury column inside the sealed top is a **vacuum** ($P = 0$).
  - **Atmospheric pressure** pushes downward on the mercury surface in the open reservoir, supporting the weight of the mercury column up inside the tube.
- **How Changes in Atmospheric Pressure Affect Column Height:**
  - **Higher atmospheric pressure:** Exerts a greater downward force on the mercury in the reservoir $\rightarrow$ pushes the mercury **higher up the tube** ($h$ increases).
  - **Lower atmospheric pressure:** Cannot support the weight of the mercury column as effectively $\rightarrow$ the mercury **falls lower down the tube** ($h$ decreases).
- **Equations:**
  - Ideal barometer (vacuum at top):
    $$P_{\text{atm}} = h \rho g$$
  - Non-ideal barometer with **trapped gas** at the top:
    $$P_{\text{total at base}} = P_{\text{trapped gas}} + h \rho g$$

#### Worked Mathematical Example 2 — November 2023 Paper 1, Question 11
> **Problem:** A simple barometer has trapped gas above the liquid column. Point X is at the base directly underneath the liquid column. The total pressure at point X is $117\text{ kPa}$. The pressure of the trapped gas is $12\text{ kPa}$. Calculate the height of the liquid above point X. *[Density of liquid $= 1.36 \times 10^4\text{ kg/m}^3$]*

**Step-by-step Solution:**
1. **Find the pressure due to the liquid column alone** (subtract the trapped gas pressure):
   $$p_{\text{liquid}} = P_{\text{total}} - P_{\text{trapped gas}} = 117\text{ kPa} - 12\text{ kPa} = 105\text{ kPa}$$
2. **Convert kilopascals to pascals (SI unit):**
   $$p_{\text{liquid}} = 105 \times 1000 = 105{,}000\text{ Pa}$$
3. **Rearrange $p = h \rho g$ to solve for $h$:**
   $$h = \frac{p_{\text{liquid}}}{\rho g}$$
4. **Substitute values ($g = 10\text{ N/kg}$):**
   $$h = \frac{105{,}000}{(1.36 \times 10^4) \times 10} = \frac{105{,}000}{136{,}000} = 0.772058\ldots\text{ m}$$
5. **Final Answer:** **$0.77\text{ m}$** (to 2 s.f.) or **$0.772\text{ m}$** (to 3 s.f., i.e. $77.2\text{ cm}$).

---

## 4. Particle Model, Pressure in Gases & Brownian Motion

### 4.1 States of Matter — Complete Comparison
| Property | Solid (e.g. Ice) | Liquid (e.g. Water) | Gas (e.g. Steam) |
|---|---|---|---|
| **Shape** | Fixed shape | No fixed shape (takes shape of container) | No fixed shape |
| **Volume** | Fixed volume | Fixed volume | Takes the full volume of the container |
| **Particle Arrangement** | **Regularly arranged**, **tightly packed** in fixed rows/lattice | **Tightly packed**, **randomly arranged** | **Further apart**, no ordered structure |
| **Particle Motion** | **Vibrate about fixed mean positions** | **Slide past one another** | **Move randomly at high speed** in all directions |
| **Compressibility** | Virtually incompressible | Virtually incompressible | **Easily compressed** (large spaces between particles) |
| **Thermal Expansion** | Expands slightly when heated | Expands more than solids | **Expands much more** than solids or liquids when heated |
| **Typical Density** | Usually **highest** (solid density usually $>$ liquid density; water/ice is an exception) | High (slightly lower than solid) | Very low |

### 4.2 How Gases Exert Pressure (Microscopic Mechanism)
Always include all four links in this chain for full exam marks:
1. Gas molecules move **randomly** at high speeds inside their container.
2. They **collide with the walls** of the container and **rebound**.
3. Rebounding causes a **change in momentum** of the molecules.
4. This rate of change of momentum exerts a **force** on the container walls, and **pressure is force per unit area** ($p = F/A$).

### 4.3 Brownian Motion
- **Definition:** The **random, haphazard movement of larger visible particles** caused by **continuous, uneven collisions with smaller, invisible particles of the fluid**.
- **Two Classic Observations:**
  1. **In liquids:** **Pollen grains** suspended in **water** move in a random, zig-zag, haphazard manner because they are continuously bombarded from all sides by smaller, fast-moving **water molecules**.
  2. **In gases:** **Smoke particles** inside a **smoke cell** (viewed through a microscope) move in a random, haphazard manner because they are continuously bombarded by invisible, fast-moving **air molecules**.
- **Fundamental Conclusion:** Brownian motion provides direct experimental evidence that **the molecules of all matter (fluids) are in continuous random motion**.

---

## 5. Changes of State — Melting, Boiling, Condensation & Evaporation

### 5.1 Overview of Mechanical Stretching & State Changes
- **Stretching a solid:** Applying a force pulls atoms slightly further apart in the direction of the force.
- **Thermal expansion & Melting:** Heating a solid increases the separation between atoms; when enough energy is supplied, atoms break free of fixed lattice positions and **melting** (solid $\rightarrow$ liquid) occurs.
- **Solidification (Freezing):** Cooling a liquid sufficiently returns it to the solid state (liquid $\rightarrow$ solid).
- **Evaporation & Boiling:** Heating a liquid allows particles to escape from the surface (**evaporation**); when enough energy is supplied at the boiling point, **boiling** (liquid $\rightarrow$ gas throughout the liquid) occurs.
- **Condensation:** Cooling a gas sufficiently returns it to the liquid state (gas $\rightarrow$ liquid), e.g. **water droplets forming when steam condenses on a cold window pane**.

### 5.2 Evaporation & Its Cooling Effect
- **Definition:** The change of a **liquid into a gas at temperatures below its boiling point**.
- **Molecular Process:**
  - Not all particles in a liquid move at the same speed (they have a spread of kinetic energies).
  - The **fastest (highest-energy) particles near the surface** have enough kinetic energy to overcome intermolecular forces and escape into the air as vapour. *(Some escaped particles may collide with air molecules and fall back into the liquid.)*
- **Why Evaporation Causes Cooling (Kinetic Theory Explanation — memorize all 4 steps!):**
  1. The **faster (more energetic) particles escape** from the surface of the liquid.
  2. The **slower (less energetic) particles are left behind** in the liquid.
  3. Therefore, the **average kinetic energy** of the remaining liquid decreases.
  4. Since temperature depends on average kinetic energy, the **temperature of the liquid decreases** (and it absorbs thermal energy from whatever surface it touches, cooling that surface).
- **Real-Life Applications:**
  - **Wet hands:** Water evaporating from wet skin absorbs thermal energy from your skin, making your hands feel cold.
  - **Sweating:** Humans start to sweat when body temperature rises more than about **$0.5\ ^\circ\text{C}$** above normal. Sweat (mostly water) emerges through tiny skin pores and absorbs thermal energy from the body as it evaporates, cooling you down.
  - **Effect of humidity:** On a **humid day**, the air already holds a high concentration of water vapour, so **sweat cannot evaporate easily**, making it harder to cool down and stay comfortable.

### 5.3 Boiling vs. Evaporation
- **Boiling** is a **very rapid form of vaporisation/evaporation**: **vapour bubbles form deep inside the liquid**, **expand**, **rise to the surface**, **burst**, and release large amounts of vapour.

| Feature | Evaporation | Boiling |
|---|---|---|
| **Temperature** | Occurs at **any temperature below the boiling point** | Occurs **only at a fixed temperature** (the boiling point, e.g. $100\ ^\circ\text{C}$ for pure water at standard atmospheric pressure) |
| **Where it happens** | Only at the **surface** of the liquid | **Throughout** the bulk of the liquid (bubbles form deep inside) |
| **Bubbles?** | No bubbles | **Vapour bubbles** form deep inside, expand, rise, and burst |
| **Speed** | Slow | **Very rapid** |
| **Temperature change** | Causes **cooling** of the remaining liquid | Temperature stays **constant** while heat is supplied |

### 5.4 Temperature During State Changes & Heating Curve of Water
- **Core Rule:** Temperature **remains completely constant** during any change of state (melting, freezing/solidification, boiling, or condensation), even though thermal energy is continuously being absorbed or released!
  - **Ice–water mixture:** A well-stirred ice–water mixture remains steadily at **$0\ ^\circ\text{C}$** until **all** the ice has melted.
  - **Boiling pure water:** Remains steadily at **$100\ ^\circ\text{C}$** (at standard atmospheric pressure) until **all** the water has turned to steam.
  - **Solidification (freezing):** Releases thermal energy to the surroundings, yet temperature does **not** fall until freezing finishes.

#### Anatomy of the Heating Curve (Temperature in $^\circ\text{C}$ vs. Heat Absorbed in $\text{J}$)
```text
Temperature (°C)
  140 |                                            / (5) Gas (Steam) heating
  100 |                   ________________________/  (4) BOILING plateau (100 °C)
      |                  /                               Liquid + Gas coexist
   50 |                 /  (3) Liquid water heating
    0 |      __________/   (2) MELTING plateau (0 °C): Solid + Liquid coexist
  -40 |     / (1) Solid (Ice) heating
      +-------------------------------------------------> Heat absorbed (J)
```

| Curve Region | Phase(s) Present | Temperature | Average Molecular Kinetic Energy ($E_k$) | Molecular Potential Energy ($E_p$) | What the Absorbed Thermal Energy Does |
|---|---|---|---|---|---|
| **(1) Below $0\ ^\circ\text{C}$ (sloped)** | Solid (ice) | **Increases** | **Increases** | Stays almost constant | Makes particles vibrate faster |
| **(2) Flat plateau at $0\ ^\circ\text{C}$** | Solid + Liquid (**Melting**) | **Constant ($0\ ^\circ\text{C}$)** | **Constant** | **Increases** | **Overcomes intermolecular forces** holding particles in a fixed solid lattice |
| **(3) $0\ ^\circ\text{C}$ to $100\ ^\circ\text{C}$ (sloped)** | Liquid (water) | **Increases** | **Increases** | Stays almost constant | Makes liquid molecules move/slide faster |
| **(4) Long flat plateau at $100\ ^\circ\text{C}$** | Liquid + Gas (**Boiling**) | **Constant ($100\ ^\circ\text{C}$)** | **Constant** | **Increases** | **Completely overcomes intermolecular forces** to separate molecules into a gas *(wider plateau than melting because boiling requires far more energy)* |
| **(5) Above $100\ ^\circ\text{C}$ (sloped)** | Gas (steam) | **Increases** | **Increases** | Stays almost constant | Makes gas molecules move faster |

> **Key Exam Phrasing:**
> *"Since the temperature remains constant during a change of state, the average **kinetic energy** of the molecules remains the same. The thermal energy supplied increases the **molecular potential energy** and is used to **overcome the intermolecular forces** holding the particles together."*

---

## 6. Kinetic Theory, Kelvin Scale & The Three Gas Laws

### 6.1 Kinetic Theory & Absolute (Kelvin) Temperature
- **Kinetic theory of gases:** All gas molecules are in **constant random motion**, meaning they all possess **kinetic energy**.
- **Temperature & speed:** Raising temperature increases the **average kinetic energy** of gas molecules — i.e. the **average speed of the molecules increases**.
- **Kelvin Scale (Absolute Temperature):**
  - **Critical Rule:** In all gas-law calculations, **temperature MUST be converted into Kelvin ($\text{K}$)**.
  - **Conversions:**
    $$T(\text{K}) = \theta(^\circ\text{C}) + 273 \qquad \text{and} \qquad \theta(^\circ\text{C}) = T(\text{K}) - 273$$
  - **Absolute zero:** **$0\text{ K}$** ($-273\ ^\circ\text{C}$) — the lowest theoretically possible temperature, where molecules have zero kinetic energy (cease moving) and exert zero pressure.
- **Experimental Strategy for Gas Laws:** There are three state variables for a **fixed mass of gas**: **Pressure ($P$)**, **Volume ($V$)**, and **Temperature ($T$)**. To investigate the relationship between any two, the **third variable must be held constant** (the **control variable**).

---

### 6.2 Boyle's Law ($P$ vs. $V$ at Constant $T$)
- **Statement:** For a **fixed mass of gas at constant temperature**, pressure is **inversely proportional** to volume.
- **Derivation & Calculation Formula:**
  $$P \propto \frac{1}{V} \implies P = \frac{\text{constant}}{V} \implies PV = \text{constant} \implies \boxed{P_1 V_1 = P_2 V_2}$$
- **Experimental Variables:**
  - **Independent variable:** Volume ($V$) *(changed by pushing/pulling a piston or plunger)*
  - **Dependent variable:** Pressure ($P$) *(depends on $V$, not the other way around)*
  - **Control variables:** Temperature ($T$) and mass of gas
- **Graphs:**
  1. **$P$ vs. $V$:** Smooth decreasing curve (hyperbola) approaching both axes without touching either.
  2. **$P$ vs. $\frac{1}{V}$:** **Straight line passing through the origin $(0,0)$** — proves $P \propto \frac{1}{V}$.
- **Kinetic Theory Explanation (Syringe/Plunger Model):**
  - Pushing the plunger **down** decreases volume ($V \downarrow$); molecules are packed into a smaller space (moving at the same average speed since $T$ is constant).
  - Molecules **collide more frequently** with the container walls.
  - More frequent collisions produce a **greater force** per unit area $\rightarrow$ **pressure increases ($P \uparrow$)**.
  - *(Pulling the plunger **up** increases volume $\rightarrow$ less frequent wall collisions $\rightarrow$ lower pressure.)*

---

### 6.3 Charles's Law ($V$ vs. $T$ at Constant $P$)
- **Statement:** For a **fixed mass of gas at constant pressure**, volume is **directly proportional** to its **absolute temperature (in Kelvin)**.
- **Derivation & Calculation Formula:**
  $$V \propto T \implies V = \text{constant} \times T \implies \frac{V}{T} = \text{constant} \implies \boxed{\frac{V_1}{T_1} = \frac{V_2}{T_2}}$$
- **Experimental Variables:**
  - **Independent variable:** Temperature ($T$)
  - **Dependent variable:** Volume ($V$)
  - **Control variables:** Pressure ($P$) *(maintained by a freely movable piston)* and mass of gas
- **Graphs:**
  1. **$V$ vs. $T\ (\text{K})$:** **Straight line passing through the origin $(0\text{ K}, 0)$**.
  2. **$V$ vs. $\theta\ (^\circ\text{C})$:** Straight line with a **positive y-intercept at $0\ ^\circ\text{C}$ ($273\text{ K}$)**; extrapolating backwards hits $V = 0$ at **$-273\ ^\circ\text{C}$ ($0\text{ K}$)**.
- **Kinetic Theory Explanation (Heated Movable-Piston Cylinder):**
  - Increasing temperature increases the **average kinetic energy** of the molecules.
  - Molecules **move faster** and **collide harder** with the container walls/piston.
  - They push the movable piston upward and **move farther apart**, **increasing the volume** of the gas (keeping pressure constant).

---

### 6.4 Pressure Law ($P$ vs. $T$ at Constant $V$)
- **Statement:** For a **fixed mass of gas at constant volume**, pressure is **directly proportional** to its **absolute temperature (in Kelvin)**.
- **Derivation & Calculation Formula:**
  $$P \propto T \implies P = \text{constant} \times T \implies \frac{P}{T} = \text{constant} \implies \boxed{\frac{P_1}{T_1} = \frac{P_2}{T_2}}$$
- **Experimental Variables:**
  - **Independent variable:** Temperature ($T$)
  - **Dependent variable:** Pressure ($P$)
  - **Control variables:** Volume ($V$) *(fixed rigid round-bottomed flask)* and mass of gas
- **Apparatus:**
  - Sealed **round-bottomed flask** containing **dry air** (fixed volume & fixed mass).
  - Submerged in a **water bath** heated from below by a Bunsen burner.
  - **Thermometer** in the water bath to measure temperature.
  - Connected via a narrow tube to a **Bourdon pressure gauge** to measure gas pressure.
- **Graphs:**
  1. **$P$ vs. $T\ (\text{K})$:** **Straight line passing through the origin $(0\text{ K}, 0)$**.
  2. **$P$ vs. $\theta\ (^\circ\text{C})$:** Straight line with a **positive y-intercept at $0\ ^\circ\text{C}$**; dashed extrapolation hits $P = 0$ at **$-273\ ^\circ\text{C}$**.
- **Kinetic Theory Explanation:**
  - Increasing temperature increases the **average kinetic energy** of the molecules.
  - Molecules **move faster** and **collide harder** (and more frequently) with the walls of the rigid container.
  - This produces a **greater rate of change of momentum**, therefore a **greater force**, and hence **pressure increases** ($p = F/A$).

---

### 6.5 Side-by-Side Comparison of All Three Gas Laws

| Law | Relationship | Equation | Independent Variable | Dependent Variable | Control Variable (+ fixed mass) | Straight-Line Graph Through Origin |
|---|---|---|---|---|---|---|
| **Boyle's Law** | $P \propto \frac{1}{V}$ | $P_1 V_1 = P_2 V_2$ | Volume ($V$) | Pressure ($P$) | **Temperature ($T$)** | $P$ vs. $\frac{1}{V}$ |
| **Charles's Law** | $V \propto T(\text{K})$ | $\frac{V_1}{T_1} = \frac{V_2}{T_2}$ | Temperature ($T$) | Volume ($V$) | **Pressure ($P$)** | $V$ vs. $T(\text{K})$ |
| **Pressure Law** | $P \propto T(\text{K})$ | $\frac{P_1}{T_1} = \frac{P_2}{T_2}$ | Temperature ($T$) | Pressure ($P$) | **Volume ($V$)** | $P$ vs. $T(\text{K})$ |

---

### 6.6 Average Kinetic Energy vs. Temperature
- **Rule:** The **average kinetic energy** of gas molecules is **directly proportional to the absolute (Kelvin) temperature**:
  $$\text{Average } E_k \propto T\ (\text{in K})$$
- **Comparing the Two Graphs:**
  - **Average $E_k\ (\text{J})$ vs. Temperature ($\text{K}$):** **Straight line through the origin $(0\text{ K}, 0\text{ J})$** $\Rightarrow$ doubling the Kelvin temperature **doubles** the average kinetic energy (e.g. $200\text{ K} \to 400\text{ K}$ doubles $\overline{E_k}$).
  - **Average $E_k\ (\text{J})$ vs. Temperature ($^\circ\text{C}$):** **Straight line NOT through the origin** (positive y-intercept at $0\ ^\circ\text{C}$) $\Rightarrow$ doubling the Celsius temperature (e.g. $20\ ^\circ\text{C} \to 40\ ^\circ\text{C}$) does **NOT** double kinetic energy (it only goes from $293\text{ K}$ to $313\text{ K}$!).

### 6.7 Practice Calculations for the Three Gas Laws
1. **Boyle's Law:** A syringe holds $60\text{ cm}^3$ of air at $100\text{ kPa}$ and constant temperature. Compressed to $20\text{ cm}^3$, find the new pressure:
   $$P_2 = \frac{P_1 V_1}{V_2} = \frac{100 \times 60}{20} = 300\text{ kPa}$$
2. **Charles's Law:** A gas occupies $200\text{ cm}^3$ at $27\ ^\circ\text{C}$ at constant pressure. Heated to $177\ ^\circ\text{C}$, find its new volume:
   - Convert to Kelvin first: $T_1 = 27 + 273 = 300\text{ K}$, $T_2 = 177 + 273 = 450\text{ K}$.
   $$V_2 = V_1 \times \frac{T_2}{T_1} = 200 \times \frac{450}{300} = 300\text{ cm}^3$$
3. **Pressure Law:** Dry air in a rigid flask is at $100\text{ kPa}$ and $27\ ^\circ\text{C}$. Heated to $87\ ^\circ\text{C}$ at constant volume, find its new pressure:
   - Convert to Kelvin first: $T_1 = 27 + 273 = 300\text{ K}$, $T_2 = 87 + 273 = 360\text{ K}$.
   $$P_2 = P_1 \times \frac{T_2}{T_1} = 100 \times \frac{360}{300} = 120\text{ kPa}$$

---

## 7. High-Yield IGCSE Edexcel Exam Traps & Mark-Scheme Checklist

- **Trap 1 — Using $^\circ\text{C}$ in Charles's Law or Pressure Law:** Always convert every temperature to Kelvin ($+ 273$) *before* substituting into $\frac{V_1}{T_1} = \frac{V_2}{T_2}$ or $\frac{P_1}{T_1} = \frac{P_2}{T_2}$.
- **Trap 2 — Forgetting unit conversions in $p = h\rho g$:** Always put $h$ in **metres ($\text{m}$)** (divide $\text{cm}$ by $100$, $\text{mm}$ by $1000$), $\rho$ in **$\text{kg/m}^3$**, and $p$ in **pascals ($\text{Pa}$)** (multiply $\text{kPa}$ by $1000$).
- **Trap 3 — Confusing kinetic and potential energy during melting/boiling:** On flat plateaus, **kinetic energy stays constant** (because temperature is constant); **molecular potential energy increases** as energy overcomes intermolecular forces.
- **Trap 4 — Missing "average" or "faster molecules" in evaporation cooling:** Always state that the **fastest (most energetic) particles near the surface** escape, leaving **slower particles behind**, so the **average kinetic energy** — and therefore **temperature** — of the remaining liquid decreases.
- **Trap 5 — Mixing up frequency vs. force of collisions in Boyle's vs. Pressure Law:**
  - **Boyle's Law ($T$ constant):** Molecules move at the **same average speed**, so pressure rises because collisions with the walls are **more frequent** (smaller volume).
  - **Pressure Law ($V$ constant):** Molecules move **faster** (higher $E_k$), so collisions are **harder** (and more frequent) $\rightarrow$ greater rate of change of momentum $\rightarrow$ greater force $\rightarrow$ greater pressure.
- **Trap 6 — Trapped gas in a barometer:** Never plug $P_{\text{total}}$ straight into $h = p/(\rho g)$ when trapped gas is above the column — always subtract $P_{\text{trapped gas}}$ first!
