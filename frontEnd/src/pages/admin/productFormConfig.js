// Categories, brands and specification fields shared by the admin and dealer Add Product forms.
import { HOME_CATEGORY_CONFIG, getHomeSpecOptions } from './homeCategoryConfig';

// MASTER DATA DICTIONARY CONFIGURATION MATRIX
export const CATEGORY_CONFIG = {
  Phones: {
    brands: ["Samsung", "Apple", "Tecno", "Infinix", "itel", "Xiaomi", "Redmi", "Poco", "Huawei", "Honor", "Nokia", "Oppo", "Vivo", "Realme", "Google", "Motorola", "OnePlus", "Nothing", "ZTE", "TCL"],
    fields: ["Model", "Operating System", "Screen Size", "Display Type", "Resolution", "Refresh Rate", "Processor", "RAM", "Storage", "Expandable Storage", "Rear Camera", "Front Camera", "Battery Capacity", "Charging Speed", "Wireless Charging", "SIM Type", "Network (2G/3G/4G/5G)", "Fingerprint Sensor", "Face Unlock", "Bluetooth Version", "Wi-Fi", "NFC", "USB Type", "Color", "Weight", "Dimensions", "Warranty"]
  },
  Laptops: {
    brands: ["HP", "Dell", "Lenovo", "Apple", "ASUS", "Acer", "MSI", "Samsung", "Huawei", "Microsoft", "LG", "Toshiba", "Fujitsu", "Panasonic", "Dynabook", "Chuwi", "Teclast", "Gigabyte", "Alienware", "Razer"],
    fields: ["Brand", "Model", "Processor", "Processor Generation", "RAM", "Storage Type", "Storage Capacity", "Graphics Card", "Operating System", "Screen Size", "Resolution", "Refresh Rate", "Touchscreen", "Keyboard Backlight", "Battery Life", "Ports", "Wi-Fi", "Bluetooth", "Webcam", "Speaker", "Weight", "Color", "Warranty"]
  },
  Television: {
    brands: ["Samsung", "LG", "Hisense", "TCL", "Nasco", "Bruhm", "Skyworth", "Sony", "Syinix", "Nexus", "Sharp", "Panasonic", "Toshiba", "Philips", "Changhong", "Haier", "Midea", "Royal", "Ailyons", "Vision"],
    fields: ["Model", "Screen Size", "Display Type", "Resolution", "Refresh Rate", "Smart TV", "Operating System", "HDR Support", "HDMI Ports", "USB Ports", "Bluetooth", "Wi-Fi", "Ethernet", "Audio Output", "Power Consumption", "Wall Mount Support", "Remote Included", "Warranty"]
  },
  Accessories: {
    brands: ["Charger", "Cable", "Power Bank", "Battery", "Phone Cover", "Mouse", "Smart Watch", "Headphones / Earbuds", "Wi-Fi Router", "Micro SD Card", "Hard Drive / SSD"],
    fields: []
  },
  ...HOME_CATEGORY_CONFIG,
  Speakers: {
    brands: ["JBL", "Bose", "Sony", "Harman Kardon", "Marshall", "Anker Soundcore", "Ultimate Ears (UE)", "Sonos", "Zebronics", "Boat", "Portronics", "Philips", "Panasonic", "Yamaha", "Logitech", "Samsung", "LG"],
    fields: ["Speaker Type", "Sound Output (RMS)", "Channel Configuration", "Connectivity Type", "Bluetooth Version", "Battery Life", "Charging Port", "Waterproof Rating", "Built-in Microphone", "RGB Lighting", "FM Radio Support", "Color", "Warranty"]
  }
};

export const ACCESSORY_SPECIFIC = {
  Charger: ["Type", "Power Output", "Fast Charging", "Port Type", "Cable Included", "Cable Length", "Color", "Warranty"],
  Cable: ["Cable Type", "Connector", "Length", "Fast Charging", "Data Transfer", "Color", "Warranty"],
  "Power Bank": ["Capacity", "Output Ports", "Input Ports", "Fast Charging", "Wireless Charging", "LED Indicator", "Weight", "Warranty"],
  Battery: ["Battery Type", "Capacity", "Voltage", "Rechargeable", "Compatibility", "Warranty"],
  "Phone Cover": ["Compatible Device", "Material", "Color", "Shockproof", "Water Resistant", "Wireless Charging Support"],
  Mouse: ["Type", "Connection", "DPI", "Buttons", "RGB Lighting", "Battery Life", "Warranty"],
  "Smart Watch": ["Brand", "Model", "Display", "Screen Size", "Battery Life", "Operating System", "Heart Rate Monitor", "GPS", "Bluetooth", "Water Resistance", "Compatibility", "Warranty"],
  "Headphones / Earbuds": ["Brand", "Type", "Connection", "Bluetooth Version", "Battery Life", "Noise Cancellation", "Microphone", "Water Resistance", "Charging Port", "Warranty"],
  "Wi-Fi Router": ["Brand", "Model", "Wi-Fi Standard", "Speed", "Frequency", "Number of Antennas", "LAN Ports", "WAN Port", "Coverage", "Security", "Warranty"],
  "Micro SD Card": ["Brand", "Capacity", "Speed Class", "Read Speed", "Write Speed", "Adapter Included", "Warranty"],
  "Hard Drive / SSD": ["Brand", "Storage Capacity", "Type", "Interface", "Read Speed", "Write Speed", "Compatibility", "Warranty"]
};

const SPEC_OPTIONS_MAP = {
  "screen size": ['4.7"', '5.0"', '5.2"', '5.4"', '5.5"', '5.7"', '5.8"', '5.9"', '6.0"', '6.1"', '6.2"', '6.3"', '6.4"', '6.5"', '6.55"', '6.6"', '6.67"', '6.7"', '6.73"', '6.74"', '6.78"', '6.8"', '6.82"', '6.9"', '7.0"'],
  "resolution": ["HD (720 × 1600)", "HD+ (720 × 1612)", "HD+ (720 × 1650)", "FHD (1080 × 1920)", "FHD+ (1080 × 2340)", "FHD+ (1080 × 2400)", "FHD+ (1080 × 2460)", "FHD+ (1080 × 2520)", "FHD+ (1116 × 2556)", "FHD+ (1170 × 2532)", "QHD (1440 × 2560)", "QHD+ (1440 × 3040)", "QHD+ (1440 × 3120)", "QHD+ (1440 × 3200)", "2K (1220 × 2712)"],
  "processor": ["Apple A15 Bionic", "Apple A16 Bionic", "Apple A17 Pro", "Apple A18", "Apple A18 Pro", "Qualcomm Snapdragon 680", "Qualcomm Snapdragon 695", "Qualcomm Snapdragon 6 Gen 1", "Qualcomm Snapdragon 7 Gen 1", "Qualcomm Snapdragon 7 Gen 3", "Qualcomm Snapdragon 7+ Gen 3", "Qualcomm Snapdragon 8 Gen 1", "Qualcomm Snapdragon 8+ Gen 1", "Qualcomm Snapdragon 8 Gen 2", "Qualcomm Snapdragon 8 Gen 3", "Qualcomm Snapdragon 8 Elite", "MediaTek Helio G85", "MediaTek Helio G88", "MediaTek Helio G91", "MediaTek Helio G99", "MediaTek Helio G100", "MediaTek Dimensity 6100+", "MediaTek Dimensity 7020", "MediaTek Dimensity 7200", "MediaTek Dimensity 7300", "MediaTek Dimensity 8200", "MediaTek Dimensity 8300", "MediaTek Dimensity 9300", "MediaTek Dimensity 9400", "Google Tensor G2", "Google Tensor G3", "Google Tensor G4", "Samsung Exynos 1380", "Samsung Exynos 1480", "Samsung Exynos 2400", "Huawei Kirin 9000S", "Huawei Kirin 9010", "Unisoc T606", "Unisoc T612", "Unisoc T620", "Unisoc T760"],
  "ram": ["2GB","NA", "3GB", "4GB", "6GB", "8GB", "12GB", "16GB", "18GB", "24GB"],
  "rear camera": ["8 MP", "12 MP", "13 MP", "16 MP", "20 MP", "24 MP", "32 MP", "48 MP", "50 MP", "64 MP", "100 MP", "108 MP", "200 MP"],
  "front camera": ["5 MP", "8 MP", "10 MP", "12 MP", "13 MP", "16 MP", "20 MP", "24 MP", "32 MP", "40 MP", "44 MP", "50 MP", "60 MP"],
  "sim type": ["Single Nano SIM", "Dual Nano SIM", "Nano SIM + eSIM", "Dual Nano SIM + eSIM", "Dual eSIM", "Single SIM (Micro SIM)", "Dual SIM (Micro SIM)", "Single SIM (Mini SIM)", "Hybrid SIM Slot (SIM + microSD)", "Dual SIM + Dedicated microSD Slot"],
  "network (2g/3g/4g/5g)": ["2G", "3G", "4G LTE", "4G LTE Advanced", "5G NSA (Non-Standalone)", "5G SA (Standalone)", "2G / 3G / 4G", "3G / 4G", "4G / 5G", "2G / 3G / 4G / 5G"],
  "network": ["2G", "3G", "4G LTE", "4G LTE Advanced", "5G NSA (Non-Standalone)", "5G SA (Standalone)", "2G / 3G / 4G", "3G / 4G", "4G / 5G", "2G / 3G / 4G / 5G"],
  "face unlock": ["Face ID", "2D Face Unlock", "3D Face Unlock", "AI Face Unlock", "Infrared Face Unlock", "No Face Unlock"],
  "color": ["Black", "White", "Silver", "Gray", "Blue", "Navy Blue", "Sky Blue", "Green", "Mint Green", "Red", "Pink", "Purple", "Lavender", "Gold", "Rose Gold", "Champagne Gold", "Titanium", "Natural Titanium", "Desert Titanium", "White Titanium", "Black Titanium", "Blue Titanium", "Graphite", "Midnight", "Starlight", "Space Gray", "Space Black", "Phantom Black", "Phantom White", "Cream", "Beige", "Yellow", "Orange", "Brown", "Coral", "Turquoise", "Violet", "Lime Green"],
  "weight": ["135 g", "140 g", "145 g", "150 g", "155 g", "160 g", "165 g", "170 g", "175 g", "180 g", "185 g", "190 g", "195 g", "200 g", "205 g", "210 g", "215 g", "220 g", "225 g", "230 g", "235 g", "240 g", "245 g", "250 g", "255 g", "260 g", "265 g", "270 g", "275 g", "280 g", "285 g", "290 g", "295 g", "300 g"],
  "dimensions": ["138.4 × 67.3 × 7.3 mm", "144.0 × 71.4 × 7.8 mm", "146.7 × 71.5 × 7.7 mm", "147.6 × 71.6 × 7.8 mm", "149.6 × 71.5 × 8.3 mm", "151.7 × 71.2 × 7.9 mm", "152.8 × 72.0 × 8.5 mm", "154.9 × 74.8 × 7.9 mm", "156.1 × 73.2 × 8.3 mm", "158.2 × 76.7 × 8.2 mm", "160.3 × 74.3 × 8.1 mm", "161.2 × 74.4 × 7.9 mm", "162.4 × 75.8 × 8.4 mm", "163.3 × 75.3 × 8.2 mm", "164.2 × 76.1 × 8.3 mm", "165.5 × 76.8 × 8.5 mm", "166.1 × 77.2 × 8.4 mm"],
  "warranty": ["No Warranty", "7 Days Seller Warranty", "14 Days Seller Warranty", "30 Days Seller Warranty", "3 Months", "6 Months", "1 Year", "18 Months", "2 Years", "3 Years", "5 Years", "Lifetime Warranty"],
  "storage": ["2GB", "4GB","NA", "8GB", "16GB", "32GB", "64GB", "128GB", "256GB", "512GB", "1TB", "2TB"],
  "operating system": ["Android 13", "Android 14", "Android 15", "Android 16", "iOS 17", "iOS 18", "iOS 26", "HarmonyOS"],
  "display type": ["AMOLED", "Super AMOLED", "Dynamic AMOLED 2X", "Super Retina XDR OLED", "OLED", "LTPO OLED", "IPS LCD", "TFT LCD"],
  "refresh rate": ["60Hz", "90Hz", "120Hz", "144Hz", "165Hz"],
  "battery capacity": ["3000 mAh", "3500 mAh", "4000 mAh", "4500 mAh", "5000 mAh", "5500 mAh", "6000 mAh", "7000 mAh"],
  "charging speed": ["10W", "15W", "18W", "20W", "25W", "33W", "45W", "67W", "80W", "100W", "120W"],
  "wireless charging": ["Yes", "No"],
  "expandable storage": ["No", "microSD up to 256GB", "microSD up to 512GB", "microSD up to 1TB", "microSD up to 2TB"],
  "fingerprint sensor": ["Under-Display (Optical)", "Under-Display (Ultrasonic)", "Side-Mounted", "Rear-Mounted", "No"],
  "bluetooth version": ["Bluetooth 4.2", "Bluetooth 5.0", "Bluetooth 5.1", "Bluetooth 5.2", "Bluetooth 5.3", "Bluetooth 5.4", "Bluetooth 6.0"],
  "wi-fi": ["Wi-Fi 4 (802.11n)", "Wi-Fi 5 (802.11ac)", "Wi-Fi 6 (802.11ax)", "Wi-Fi 6E (802.11ax)", "Wi-Fi 7 (802.11be)"],
  "nfc": ["Yes", "No"],
  "usb type": ["USB Type-C", "USB Type-C 2.0", "USB Type-C 3.2", "Micro-USB", "Lightning"]
};

// Isolated option arrays for Television configurations only
const TV_SPEC_OPTIONS = {
  "screen size": ["19-inch", "22-inch", "24-inch", "28-inch", "32-inch", "40-inch", "42-inch", "43-inch", "48-inch", "50-inch", "55-inch", "58-inch", "60-inch", "65-inch", "70-inch", "75-inch", "77-inch", "83-inch", "85-inch", "86-inch", "88-inch", "97-inch", "98-inch", "100-inch", "110-inch", "115-inch"],
  "resolution": ["HD (1366 × 768)", "Full HD (1920 × 1080)", "2K (2048 × 1080)", "4K UHD (3840 × 2160)", "4K DCI (4096 × 2160)", "5K (5120 × 2880)", "8K UHD (7680 × 4320)"],
  "hdr support": ["No HDR", "HDR10", "HDR10+", "HDR10+ Adaptive", "HDR10+ Gaming", "Dolby Vision", "Dolby Vision IQ", "HLG (Hybrid Log-Gamma)", "Advanced HDR by Technicolor"],
  "usb ports": ["No USB Port", "1 x USB 2.0", "2 x USB 2.0", "3 x USB 2.0", "1 x USB 3.0", "2 x USB 3.0", "3 x USB 3.0", "1 x USB-C", "2 x USB-C", "1 x USB 2.0 + 1 x USB 3.0", "2 x USB 2.0 + 1 x USB 3.0", "2 x USB 3.0 + 1 x USB-C", "2 x USB 2.0 + 2 x USB 3.0", "2 x USB 3.0 + 2 x USB-C"],
  "power consumption": ["< 30W", "30W", "40W", "50W", "60W", "70W", "80W", "90W", "100W", "110W", "120W", "130W", "140W", "150W", "160W", "170W", "180W", "190W", "200W", "220W", "250W", "300W", "350W", "400W", "450W", "500W", "> 500W"],
  "wall mount support": ["Not Supported", "Supported", "VESA 75 × 75 mm", "VESA 100 × 100 mm", "VESA 100 × 200 mm", "VESA 200 × 100 mm", "VESA 200 × 200 mm", "VESA 300 × 200 mm", "VESA 300 × 300 mm", "VESA 400 × 200 mm", "VESA 400 × 300 mm", "VESA 400 × 400 mm", "VESA 600 × 400 mm", "VESA 800 × 400 mm", "VESA 800 × 600 mm"],
  "remote included": ["No Remote Included", "Standard IR Remote", "Voice Remote", "Smart Remote", "SolarCell Remote", "Magic Remote", "Bluetooth Remote", "Rechargeable Remote", "Premium Smart Remote"],
  "processor": ["Quad-Core Processor", "Quad-Core 4K Processor", "Crystal Processor 4K", "Crystal Processor 4K+", "NQ4 AI Gen2 Processor", "NQ4 AI Gen3 Processor", "NQ8 AI Gen2 Processor", "NQ8 AI Gen3 Processor", "α5 AI Processor Gen7", "α5 AI Processor Gen8", "α7 AI Processor Gen7", "α7 AI Processor Gen8", "α9 AI Processor Gen7", "α9 AI Processor Gen8", "Cognitive Processor XR", "XR Processor", "Pentonic 700", "Pentonic 1000", "Pentonic 2000", "AiPQ Processor", "AiPQ Pro Processor", "VIDAA Smart Processor", "X1 Processor", "X1 Ultimate Processor", "Neo Quantum Processor 4K", "Neo Quantum Processor 8K"],
  "smart tv": ["No", "Yes"],
  "operating system": ["Not Smart", "Android TV", "Google TV", "Tizen OS", "webOS", "VIDAA OS", "Fire TV OS", "Roku TV OS", "Titan OS", "HarmonyOS", "Saphi OS", "Linux OS", "My Home Screen", "Xiaomi PatchWall", "Coolita OS"],
  "hdmi ports": ["No HDMI Port", "1 x HDMI", "2 x HDMI", "3 x HDMI", "4 x HDMI", "5 x HDMI", "1 x HDMI 2.0", "2 x HDMI 2.0", "3 x HDMI 2.0", "4 x HDMI 2.0", "1 x HDMI 2.1", "2 x HDMI 2.1", "3 x HDMI 2.1", "4 x HDMI 2.1", "2 x HDMI 2.0 + 2 x HDMI 2.1", "3 x HDMI 2.0 + 1 x HDMI 2.1"],
  "wi-fi": ["No Wi-Fi", "Wi-Fi 4 (802.11n)", "Wi-Fi 5 (802.11ac)", "Wi-Fi 6 (802.11ax)", "Wi-Fi 6E (802.11ax)", "Wi-Fi 7 (802.11be)", "Dual-Band Wi-Fi", "Tri-Band Wi-Fi"],
  "ethernet": ["No Ethernet Port", "1 x Ethernet (RJ45)", "2 x Ethernet (RJ45)", "Fast Ethernet (10/100 Mbps)", "Gigabit Ethernet (10/100/1000 Mbps)", "2.5 Gigabit Ethernet", "10 Gigabit Ethernet"],
  "audio output": ["10W", "16W", "20W", "24W", "30W", "40W", "50W", "60W", "70W", "80W", "90W", "100W", "120W"],
  "bluetooth": ["Not Supported", "Bluetooth 4.2", "Bluetooth 5.0", "Bluetooth 5.1", "Bluetooth 5.2", "Bluetooth 5.3", "Bluetooth 5.4"]
};

const LAPTOP_SPEC_OPTIONS = {
  "ram": SPEC_OPTIONS_MAP["ram"],
  "storage type": ["SSD", "HDD", "eMMC", "UFS", "Hybrid (SSD + HDD)"],
  "storage capacity": ["32GB", "64GB", "128GB", "256GB", "320GB", "500GB", "512GB", "750GB", "1TB", "2TB", "4TB", "6TB", "8TB"],
  "screen size": ["10.1-inch", "10.5-inch", "11.0-inch", "11.6-inch", "12.0-inch", "12.1-inch", "12.3-inch", "12.4-inch", "12.5-inch", "13.0-inch", "13.3-inch", "13.4-inch", "13.5-inch", "13.6-inch", "13.9-inch", "14.0-inch", "14.2-inch", "14.5-inch", "15.0-inch", "15.3-inch", "15.4-inch", "15.6-inch", "16.0-inch", "16.1-inch", "16.2-inch", "17.0-inch", "17.3-inch", "18.0-inch"],
  "touchscreen": ["YES", "NO"],
  "keyboard backlight": ["YES", "NO"],
  "battery life": ["Up to 4 hours", "Up to 5 hours", "Up to 6 hours", "Up to 7 hours", "Up to 8 hours", "Up to 9 hours", "Up to 10 hours", "Up to 11 hours", "Up to 12 hours", "Up to 13 hours", "Up to 14 hours", "Up to 15 hours", "Up to 16 hours", "Up to 17 hours", "Up to 18 hours", "Up to 19 hours", "Up to 20 hours", "Up to 21 hours", "Up to 22 hours", "Up to 24 hours", "Up to 26 hours", "Up to 28 hours", "Up to 30 hours", "2-cell Li-ion", "3-cell Li-ion", "4-cell Li-ion", "6-cell Li-ion", "8-cell Li-ion", "2-cell Li-Polymer", "3-cell Li-Polymer", "4-cell Li-Polymer", "6-cell Li-Polymer", "8-cell Li-Polymer", "38Wh Li-ion", "40Wh Li-ion", "41Wh Li-ion", "42Wh Li-ion", "45Wh Li-ion", "48Wh Li-ion", "50Wh Li-ion", "52Wh Li-ion", "54Wh Li-ion", "56Wh Li-ion", "57Wh Li-ion", "60Wh Li-ion", "63Wh Li-ion", "65Wh Li-ion", "68Wh Li-ion", "70Wh Li-ion", "72Wh Li-ion", "75Wh Li-ion", "80Wh Li-ion", "83Wh Li-ion", "86Wh Li-ion", "90Wh Li-ion", "93Wh Li-ion", "95Wh Li-ion", "99Wh Li-ion", "49.9Wh Li-Polymer", "56Wh Li-Polymer", "60Wh Li-Polymer", "70Wh Li-Polymer", "75Wh Li-Polymer", "84Wh Li-Polymer", "90Wh Li-Polymer", "99.5Wh Li-Polymer"],
  "ports": ["USB 2.0", "USB 3.0 Type-A", "USB 3.1 Type-A", "USB 3.2 Gen 1 Type-A", "USB 3.2 Gen 2 Type-A", "USB Type-C", "USB Type-C 3.2 Gen 1", "USB Type-C 3.2 Gen 2", "USB Type-C 3.2 Gen 2x2", "USB4", "Thunderbolt 3", "Thunderbolt 4", "Thunderbolt 5", "HDMI 1.4", "HDMI 2.0", "HDMI 2.1", "DisplayPort", "Mini DisplayPort", "VGA", "RJ-45 Ethernet", "3.5mm Audio Jack", "Microphone Jack", "Headphone/Microphone Combo Jack", "SD Card Reader", "microSD Card Reader", "Smart Card Reader", "SIM Card Slot", "Nano SIM Slot", "Kensington Lock Slot", "Docking Connector", "Proprietary Charging Port", "DC Power Input"],
  "webcam": ["No Webcam", "480p VGA Webcam", "720p HD Webcam", "720p HD IR Webcam", "1080p Full HD Webcam", "1080p Full HD IR Webcam", "1440p QHD Webcam", "1440p QHD IR Webcam", "5MP Webcam", "5MP IR Webcam", "8MP Webcam", "Privacy Shutter", "Electronic Privacy Shutter (eShutter)", "Windows Hello IR Camera", "AI Camera", "AI IR Camera", "Dual Camera", "Ultra HD Webcam"],
  "speaker": ["Mono Speaker", "Dual Stereo Speakers", "Quad Speakers", "Dolby Audio Speakers", "Dolby Atmos Speakers", "Harman Kardon Speakers", "Bang & Olufsen (B&O) Speakers", "Poly Studio Speakers", "JBL Speakers", "Dynaudio Speakers", "Nahimic Audio", "Tuned by AKG", "Tuned by Dolby", "Hi-Res Audio Speakers", "Smart Amplifier Speakers", "AI Noise-Canceling Speakers"],
  "operating system": ["Windows 11 Home", "Windows 11 Pro", "Windows 11 Home Single Language", "Windows 10 Home", "Windows 10 Pro", "Windows 10 Pro Downgrade", "FreeDOS", "DOS", "Ubuntu", "Ubuntu LTS", "Linux", "ChromeOS", "ChromeOS Flex", "macOS Sequoia", "macOS Tahoe", "No Operating System"],
  "graphics card": ["Intel UHD Graphics", "Intel Iris Xe Graphics", "Intel Arc Graphics", "Intel Arc 130V Graphics", "Intel Arc 140V Graphics", "Intel Arc 140T Graphics", "AMD Radeon Graphics", "AMD Radeon 660M", "AMD Radeon 680M", "AMD Radeon 740M", "AMD Radeon 760M", "AMD Radeon 780M", "AMD Radeon 880M", "AMD Radeon 890M", "Apple 8-core GPU", "Apple 10-core GPU", "Apple 16-core GPU", "Apple 20-core GPU", "Apple 32-core GPU", "Apple 40-core GPU", "NVIDIA GeForce RTX 5090 Laptop GPU", "NVIDIA GeForce RTX 5080 Laptop GPU", "NVIDIA GeForce RTX 5070 Ti Laptop GPU", "NVIDIA GeForce RTX 5070 Laptop GPU", "NVIDIA GeForce RTX 5060 Laptop GPU", "NVIDIA GeForce RTX 5050 Laptop GPU", "NVIDIA GeForce RTX 4090 Laptop GPU", "NVIDIA GeForce RTX 4080 Laptop GPU", "NVIDIA GeForce RTX 4070 Laptop GPU", "NVIDIA GeForce RTX 4060 Laptop GPU", "NVIDIA GeForce RTX 4050 Laptop GPU", "NVIDIA GeForce RTX 3080 Ti Laptop GPU", "NVIDIA GeForce RTX 3080 Laptop GPU", "NVIDIA GeForce RTX 3070 Ti Laptop GPU", "NVIDIA GeForce RTX 3070 Laptop GPU", "NVIDIA GeForce RTX 3060 Laptop GPU", "NVIDIA GeForce RTX 3050 Ti Laptop GPU", "NVIDIA GeForce RTX 3050 Laptop GPU", "NVIDIA GeForce GTX 1660 Ti", "NVIDIA GeForce GTX 1650", "NVIDIA GeForce GTX 1050 Ti", "NVIDIA GeForce GTX 1050", "NVIDIA RTX 5000 Ada Generation Laptop GPU", "NVIDIA RTX 4000 Ada Generation Laptop GPU", "NVIDIA RTX 3000 Ada Generation Laptop GPU", "NVIDIA RTX 2000 Ada Generation Laptop GPU", "NVIDIA RTX A5500 Laptop GPU", "NVIDIA RTX A5000 Laptop GPU", "NVIDIA RTX A4500 Laptop GPU", "NVIDIA RTX A4000 Laptop GPU", "NVIDIA RTX A3000 Laptop GPU", "NVIDIA RTX A2000 Laptop GPU", "AMD Radeon RX 7900M", "AMD Radeon RX 7700S", "AMD Radeon RX 7600S", "AMD Radeon RX 7600M XT", "AMD Radeon RX 7600M", "AMD Radeon RX 6850M XT", "AMD Radeon RX 6800M", "AMD Radeon RX 6700M", "AMD Radeon RX 6600M", "AMD Radeon RX 6550M", "AMD Radeon RX 6500M"],
  "processor generation": ["Intel 8th Gen", "Intel 9th Gen", "Intel 10th Gen", "Intel 11th Gen", "Intel 12th Gen", "Intel 13th Gen", "Intel 14th Gen", "Intel Core Series 1", "Intel Core Series 2", "Intel Core Ultra Series 1", "Intel Core Ultra Series 2", "Intel Core Ultra Series 3", "AMD Ryzen 3000 Series", "AMD Ryzen 4000 Series", "AMD Ryzen 5000 Series", "AMD Ryzen 6000 Series", "AMD Ryzen 7000 Series", "AMD Ryzen 8000 Series", "AMD Ryzen AI 300 Series", "Apple M1", "Apple M1 Pro", "Apple M1 Max", "Apple M1 Ultra", "Apple M2", "Apple M2 Pro", "Apple M2 Max", "Apple M2 Ultra", "Apple M3", "Apple M3 Pro", "Apple M3 Max", "Apple M4", "Apple M4 Pro", "Apple M4 Max", "Snapdragon 8cx Gen 3", "Snapdragon X Plus", "Snapdragon X Elite"],
  "processor": ["Intel Core Ultra 5 125H", "Intel Core Ultra 5 225H", "Intel Core Ultra 7 155H", "Intel Core Ultra 7 165H", "Intel Core Ultra 7 255H", "Intel Core Ultra 9 185H", "Intel Core Ultra 9 285H", "Intel Core i9-14900HX", "Intel Core i9-14900H", "Intel Core i9-13980HX", "Intel Core i9-13900HX", "Intel Core i9-12900HX", "Intel Core i7-14700HX", "Intel Core i7-14700H", "Intel Core i7-14650HX", "Intel Core i7-13700HX", "Intel Core i7-13700H", "Intel Core i7-13620H", "Intel Core i7-12700H", "Intel Core i7-12650H", "Intel Core i7-1255U", "Intel Core i7-1195G7", "Intel Core i5-14500HX", "Intel Core i5-14450HX", "Intel Core i5-13500H", "Intel Core i5-13420H", "Intel Core i5-1335U", "Intel Core i5-12500H", "Intel Core i5-12450H", "Intel Core i5-1235U", "Intel Core i5-1135G7", "Intel Core i3-1315U", "Intel Core i3-1215U", "Intel Core i3-1115G4", "Intel Pentium Gold 8505", "Intel N200", "Intel N100", "Intel Celeron N5100", "Intel Celeron N4500", "AMD Ryzen 9 9955HX", "AMD Ryzen 9 9955HX3D", "AMD Ryzen 9 8945HS", "AMD Ryzen 9 7945HX", "AMD Ryzen 9 7940HS", "AMD Ryzen 7 8845HS", "AMD Ryzen 7 8840HS", "AMD Ryzen 7 7840HS", "AMD Ryzen 7 7735HS", "AMD Ryzen 7 7730U", "AMD Ryzen 7 6800H", "AMD Ryzen 7 5800H", "AMD Ryzen 5 8645HS", "AMD Ryzen 5 8540U", "AMD Ryzen 5 7640HS", "AMD Ryzen 5 7535HS", "AMD Ryzen 5 7530U", "AMD Ryzen 5 6600H", "AMD Ryzen 5 5625U", "AMD Ryzen 5 5500U", "AMD Ryzen 3 7320U", "AMD Ryzen 3 5300U", "AMD Athlon Silver 7120U", "AMD Athlon Gold 7220U", "Snapdragon X Elite X1E-84-100", "Snapdragon X Elite X1E-80-100", "Snapdragon X Plus X1P-64-100", "Apple M1", "Apple M1 Pro", "Apple M1 Max", "Apple M2", "Apple M2 Pro", "Apple M2 Max", "Apple M3", "Apple M3 Pro", "Apple M3 Max", "Apple M4", "Apple M4 Pro", "Apple M4 Max"]
};

const CATEGORY_SPEC_OPTIONS = {
  Phones: SPEC_OPTIONS_MAP,
  Laptops: LAPTOP_SPEC_OPTIONS,
  Television: TV_SPEC_OPTIONS,
};

// Suggested values for a field; admins can still type anything else.
export const getSpecOptions = (category, field) => {
  if (HOME_CATEGORY_CONFIG[category]) return getHomeSpecOptions(category, field);
  const key = field.toLowerCase();
  const shared = ['color', 'warranty'].includes(key) ? SPEC_OPTIONS_MAP[key] : [];
  return CATEGORY_SPEC_OPTIONS[category]?.[key] || shared;
};
