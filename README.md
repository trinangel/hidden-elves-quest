# Christmas Around the World: Hidden Elves Quest

Mobile-first EFL winter camp web application for 5th/6th-grade elementary students in South Korea.

## Quick Start

```bash
npm start
```

Then open `http://localhost:3000` on the teacher computer (or the **Tablet Wi-Fi URL** printed in the terminal on the 4 student tablets).

## Teacher Access
- **Teacher PIN:** `1225`
- **Live Hunt Tracker (Period 3):** Shows the 4×4 team-by-country matrix, quiz attempt counts (highlighting groups with 2+ tries), and a live postcard ticker. Includes **Load Sample Classroom Data** and **Reset Demo Data**.
- **Period 4 Gallery Mixer:** Filterable postcard wall by Country and Team with a large-font presentation modal and **Read Sentence Aloud** audio.

## QR Code Deep-Links
Print QR codes for each hallway wall pointing to:
- Practice Demo (Korea): `/?station=demo`
- Mexico (Las Posadas): `/?station=mexico`
- Japan (Christmas Eve Lights & Cake): `/?station=japan`
- Australia (Summer Beach Christmas): `/?station=australia`
- Norway (Julebukk & Rice Porridge): `/?station=norway`

## Staggered Collision-Free Routes
- **Red Elves:** Mexico → Japan → Norway → Australia
- **Green Elves:** Japan → Australia → Mexico → Norway
- **Gold Elves:** Australia → Norway → Japan → Mexico
- **Blue Elves:** Norway → Mexico → Australia → Japan
