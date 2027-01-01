// Shared by the Add Product and Update Product forms.
const APPLIANCES = {
  brands: [
    "Nasco", "Binatone", "Philips", "Kenwood", "Moulinex", "Tefal", "Russell Hobbs", "Black+Decker", "Braun", "Bosch",
    "Panasonic", "Samsung", "LG", "Hisense", "Midea", "Sharp", "Toshiba", "Haier", "Beko", "Whirlpool",
    "Electrolux", "Siemens", "Smeg", "KitchenAid", "Cuisinart", "Hamilton Beach", "Breville", "De'Longhi", "Morphy Richards", "Ninja",
    "Instant Pot", "NutriBullet", "Oster", "Sokany", "Silver Crest", "Saachi", "Geepas", "Sonifer", "Century", "Scanfrost",
    "Bruhm", "Nexus", "Westpoint", "Royal", "Syinix", "Akai", "Ailyons", "Hotpoint", "Von", "Ramtons", "Mika",
    "Dyson", "Shark", "Hoover", "Karcher", "Xiaomi", "Decakila", "Oraimo"
  ],
  fields: [
    "Appliance Type", "Model", "Capacity", "Power (Watts)", "Voltage", "Energy Rating", "Number of Burners", "Fuel / Power Source",
    "Speed Settings", "Temperature Control", "Timer", "Control Type", "Preset Programs", "Display", "Auto Shut-Off", "Overheat Protection",
    "Non-Stick Coating", "Body Material", "Jug / Bowl Material", "Blade Material", "Attachments Included", "Dishwasher Safe Parts",
    "Noise Level", "Cord Length", "Plug Type", "Color", "Dimensions", "Weight", "Country of Origin", "Warranty"
  ]
};

// Suggestions only: admins can still type any other value.
const APPLIANCE_OPTIONS = {
  "Appliance Type": [
    "Blender", "Hand Blender", "Food Processor", "Juicer", "Stand Mixer", "Hand Mixer", "Meat Grinder", "Yam Pounder", "Microwave Oven", "Electric Oven",
    "Toaster Oven", "Gas Cooker", "Table Top Gas Stove", "Electric Cooker", "Hot Plate", "Induction Cooker", "Infrared Cooker", "Rice Cooker", "Pressure Cooker", "Slow Cooker",
    "Air Fryer", "Deep Fryer", "Electric Grill", "Sandwich Maker", "Waffle Maker", "Toaster", "Popcorn Maker", "Electric Kettle", "Coffee Maker", "Water Dispenser",
    "Dishwasher", "Cooker Hood", "Steam Iron", "Dry Iron", "Garment Steamer", "Vacuum Cleaner", "Standing Fan", "Table Fan", "Ceiling Fan", "Wall Fan",
    "Rechargeable Fan", "Air Cooler", "Air Purifier", "Humidifier", "Room Heater", "Water Heater", "Sewing Machine"
  ],
  "Capacity": ["0.5 L", "1 L", "1.5 L", "1.7 L", "1.8 L", "2 L", "2.5 L", "3 L", "4 L", "5 L", "6 L", "8 L", "10 L", "20 L", "25 L", "30 L", "45 L", "60 L", "2 Slices", "4 Slices"],
  "Power (Watts)": ["300 W", "500 W", "600 W", "700 W", "800 W", "1000 W", "1200 W", "1500 W", "1800 W", "2000 W", "2200 W", "2400 W", "3000 W"],
  "Voltage": ["220-240 V, 50 Hz", "220-240 V, 50/60 Hz", "110-240 V, 50/60 Hz", "12 V DC"],
  "Energy Rating": ["1 Star", "2 Star", "3 Star", "4 Star", "5 Star"],
  "Number of Burners": ["1", "2", "3", "4", "5", "6", "3 Gas + 1 Electric", "4 Gas + 2 Electric"],
  "Fuel / Power Source": ["Electric", "Gas (LPG)", "Gas + Electric", "Rechargeable Battery", "Battery + Electric", "Solar"],
  "Speed Settings": ["1 Speed", "2 Speeds", "2 Speeds + Pulse", "3 Speeds", "4 Speeds", "5 Speeds", "6 Speeds", "Variable Speed"],
  "Temperature Control": ["No", "Yes", "Adjustable Thermostat"],
  "Timer": ["No", "Yes", "30 Minutes", "60 Minutes", "120 Minutes", "24-Hour Delay Timer"],
  "Control Type": ["Mechanical Knob", "Push Button", "Digital", "Touch Control", "Remote Control", "App / Wi-Fi Control"],
  "Preset Programs": ["None", "4", "6", "8", "10", "12"],
  "Display": ["None", "LED", "LCD", "Indicator Light Only"],
  "Auto Shut-Off": ["Yes", "No"],
  "Overheat Protection": ["Yes", "No"],
  "Non-Stick Coating": ["Yes", "No"],
  "Body Material": ["Stainless Steel", "Plastic", "Glass", "Aluminium", "Cast Iron", "Ceramic", "Plastic + Stainless Steel"],
  "Jug / Bowl Material": ["Glass", "Plastic", "Stainless Steel", "Aluminium", "Ceramic"],
  "Blade Material": ["Stainless Steel", "Plastic", "Metal"],
  "Dishwasher Safe Parts": ["Yes", "No"],
  "Cord Length": ["0.8 m", "1 m", "1.2 m", "1.5 m", "1.8 m", "2 m"],
  "Plug Type": ["UK 3-Pin (Type G)", "EU 2-Pin (Type C)", "Schuko (Type F)"],
  "Color": ["Black", "White", "Silver", "Gray", "Red", "Blue", "Green", "Cream", "Gold"],
  "Warranty": ["No Warranty", "3 Months", "6 Months", "1 Year", "2 Years", "3 Years", "5 Years"]
};

const YES_NO = ["Yes", "No"];
const COMMON_OPTIONS = {
  "Energy Rating": APPLIANCE_OPTIONS["Energy Rating"],
  "Voltage": APPLIANCE_OPTIONS["Voltage"],
  "Color": APPLIANCE_OPTIONS["Color"],
  "Warranty": [...APPLIANCE_OPTIONS["Warranty"], "10 Years (Compressor)"],
  "Compressor Type": ["Inverter", "Fixed Speed", "Rotary", "Reciprocating", "Tropical"]
};

const FRIDGE = {
  brands: ["Nasco", "Hisense", "LG", "Samsung", "Midea", "Nexus", "Bruhm", "Scanfrost", "Westpoint", "Haier", "Haier Thermocool", "Beko", "Sharp", "Panasonic", "Whirlpool", "Bosch", "Royal", "Daewoo", "Electrolux", "Binatone", "TCL", "Skyworth", "Syinix", "Toshiba", "Hitachi", "Siemens", "Smeg", "Ignis", "Ariston", "Akai"],
  fields: ["Model", "Capacity (Litres)", "Door Type", "Defrost Type", "Compressor Type", "Energy Rating", "Cooling Technology", "Temperature Control", "Water Dispenser", "Ice Maker", "Shelves", "Fridge Volume", "Freezer Volume", "Refrigerant", "Climate Class", "Noise Level", "Voltage", "Power Consumption", "Lock and Key", "Dimensions", "Weight", "Color", "Country of Origin", "Warranty"]
};
const FRIDGE_OPTIONS = {
  ...COMMON_OPTIONS,
  "Capacity (Litres)": ["50 L", "90 L", "120 L", "150 L", "200 L", "250 L", "300 L", "350 L", "400 L", "500 L", "600 L"],
  "Door Type": ["Single Door", "Double Door (Top Freezer)", "Double Door (Bottom Freezer)", "Side by Side", "French Door", "Four Door", "Chest Freezer", "Upright Freezer", "Glass Door Display", "Table Top"],
  "Defrost Type": ["Manual Defrost", "Automatic Defrost", "Frost Free (No Frost)", "Low Frost"],
  "Cooling Technology": ["Direct Cool", "Multi Air Flow", "Total No Frost", "Dual Cooling"],
  "Temperature Control": ["Mechanical", "Electronic", "Digital Touch"],
  "Water Dispenser": YES_NO,
  "Ice Maker": ["No", "Manual (Ice Tray)", "Automatic"],
  "Shelves": ["Toughened Glass", "Wire", "Plastic"],
  "Refrigerant": ["R600a", "R134a", "R290"],
  "Climate Class": ["N", "ST", "T", "N-ST", "N-T", "SN-T"],
  "Lock and Key": YES_NO
};

const AIR_CONDITIONS = {
  brands: ["Hisense", "LG", "Samsung", "Midea", "Nasco", "Bruhm", "Nexus", "Daikin", "Gree", "TCL", "Haier", "Panasonic", "Sharp", "Carrier", "York", "Chigo", "Scanfrost", "Westpoint", "Royal", "Skyworth", "Mitsubishi Electric", "Toshiba", "Fujitsu", "Hitachi", "Trane", "AUX", "Syinix", "Akai", "Binatone", "Super General"],
  fields: ["Model", "Type", "Horse Power (HP)", "Cooling Capacity", "Energy Rating", "Inverter", "Compressor Type", "Refrigerant Type", "Power Consumption", "Annual Energy Consumption", "Remote Control", "Wi-Fi Control", "Timer", "Turbo Mode", "Sleep Mode", "Auto Restart", "Air Filter", "Anti-Rust Coating", "Installation Kit Included", "Noise Level", "Voltage", "Indoor Unit Model", "Outdoor Unit Model", "Indoor Unit Dimensions", "Outdoor Unit Dimensions", "Color", "Country of Origin", "Warranty"]
};
const AIR_CONDITION_OPTIONS = {
  ...COMMON_OPTIONS,
  "Type": ["Split (Wall Mounted)", "Window", "Portable", "Floor Standing", "Ceiling Cassette", "Multi-Split", "Ducted"],
  "Horse Power (HP)": ["1.0 HP", "1.5 HP", "2.0 HP", "2.5 HP", "3.0 HP", "4.0 HP", "5.0 HP"],
  "Cooling Capacity": ["9,000 BTU/h", "12,000 BTU/h", "18,000 BTU/h", "24,000 BTU/h", "30,000 BTU/h", "36,000 BTU/h", "48,000 BTU/h"],
  "Inverter": YES_NO,
  "Refrigerant Type": ["R32", "R410A", "R290", "R22"],
  "Remote Control": YES_NO,
  "Wi-Fi Control": YES_NO,
  "Timer": YES_NO,
  "Turbo Mode": YES_NO,
  "Sleep Mode": YES_NO,
  "Auto Restart": YES_NO,
  "Air Filter": ["Washable Dust Filter", "HEPA Filter", "Activated Carbon Filter", "Anti-Bacterial Filter"],
  "Anti-Rust Coating": ["No", "Gold Fin", "Blue Fin"],
  "Installation Kit Included": YES_NO
};

const WASHING_MACHINES = {
  brands: ["Hisense", "LG", "Samsung", "Midea", "Nasco", "Bruhm", "Nexus", "Panasonic", "Sharp", "Haier", "Scanfrost", "Westpoint", "Royal", "TCL", "Skyworth", "Bosch", "Beko", "Whirlpool", "Electrolux", "Siemens", "Toshiba", "Hitachi", "Daewoo", "Ariston", "Indesit", "Hotpoint", "Candy", "Hoover", "Binatone", "Syinix", "Akai"],
  fields: ["Model", "Type", "Capacity", "Dryer Capacity", "Loading Type", "Spin Speed", "Motor Type", "Energy Rating", "Number of Programs", "Quick Wash", "Water Heating", "Digital Display", "Child Lock", "Delay Timer", "Drum Material", "Wi-Fi Control", "Water Consumption", "Power Consumption", "Noise Level", "Voltage", "Color", "Dimensions", "Weight", "Country of Origin", "Warranty"]
};
const WASHING_MACHINE_OPTIONS = {
  ...COMMON_OPTIONS,
  "Type": ["Fully Automatic", "Semi-Automatic (Twin Tub)", "Single Tub", "Washer Dryer Combo", "Dryer"],
  "Capacity": ["5 kg", "6 kg", "7 kg", "8 kg", "9 kg", "10 kg", "11 kg", "12 kg", "13 kg", "15 kg", "18 kg", "20 kg"],
  "Dryer Capacity": ["No Dryer", "4 kg", "5 kg", "6 kg", "7 kg", "8 kg"],
  "Loading Type": ["Front Load", "Top Load"],
  "Spin Speed": ["700 RPM", "800 RPM", "1000 RPM", "1200 RPM", "1400 RPM", "1600 RPM"],
  "Motor Type": ["Inverter Direct Drive", "Inverter Belt Drive", "Universal Motor"],
  "Number of Programs": ["3", "6", "8", "10", "12", "14", "15", "16"],
  "Quick Wash": ["No", "15 Minutes", "30 Minutes"],
  "Water Heating": YES_NO,
  "Digital Display": YES_NO,
  "Child Lock": YES_NO,
  "Delay Timer": ["No", "Up to 24 Hours"],
  "Drum Material": ["Stainless Steel", "Plastic"],
  "Wi-Fi Control": YES_NO
};

export const HOME_CATEGORY_CONFIG = {
  Fridge: FRIDGE,
  "Air Conditions": AIR_CONDITIONS,
  "Washing Machines": WASHING_MACHINES,
  Appliances: APPLIANCES
};

const HOME_SPEC_OPTIONS = {
  Fridge: FRIDGE_OPTIONS,
  "Air Conditions": AIR_CONDITION_OPTIONS,
  "Washing Machines": WASHING_MACHINE_OPTIONS,
  Appliances: APPLIANCE_OPTIONS
};

export const getHomeSpecOptions = (category, field) => HOME_SPEC_OPTIONS[category]?.[field] || [];

// Blank specs are left out instead of being saved as "N/A".
export const toSpecificationsArray = (specs) => Object.entries(specs)
  .filter(([, value]) => String(value ?? '').trim())
  .map(([key, value]) => ({ key, value: String(value).trim() }));
