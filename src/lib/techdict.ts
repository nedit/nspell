// Technical / professional dictionary — HVAC, IT, engineering, science terms
// Built-in set + user-managed localStorage set

const RAW_TECH = `
HVAC hvac AHU ahu RTU rtu FCU fcu VAV vav VRF vrf VRV vrv
chiller chillers compressor compressors condenser condensers
evaporator evaporators thermostat thermostats humidifier dehumidifier
ductwork ducting damper dampers diffuser diffusers grille grilles
refrigerant refrigerants coolant coolants glycol antifreeze
BTU BTUH kW kWh MWh CFM GPM PSI psi PSIG ASHRAE
EER SEER COP HSPF AFUE
enthalpy psychrometric adiabatic isothermal isentropic
plenum plenums manifold manifolds
economiser economizer coil coils finned
setpoint setpoints deadband hysteresis
VFD inverter inverters actuator actuators
BMS BEMS DDC PLC SCADA HMI PID
BACnet Modbus LonWorks KNX MQTT OPC
sensor sensors transmitter transmitters transducer transducers
thermocouple thermocouples RTD thermistor
flowmeter flowmeters manometer anemometer hygrometer
commissioning recommissioning retro-commissioning
balancing TAB decommissioning startup shutdown
insulation lagging cladding vapour-barrier
ductile galvanised galvanized flange flanged
weld welded soldered brazed
piping pipework valve valves
solenoid solenoids pneumatic hydraulic
centrifugal reciprocating rotary scroll screw
boiler boilers furnace furnaces burner burners
radiator radiators convector convectors
underfloor radiant baseboard fancoil
exhaust ventilation infiltration exfiltration
pressurisation pressurization
makeup recirculation bypass
filtration HEPA MERV ULPA particulate
IAQ IEQ CO2 VOC PM2.5 PM10 ppm
IT ITIL SaaS PaaS IaaS API REST SOAP GraphQL JSON XML YAML CSV
HTTP HTTPS TCP UDP IP DNS DHCP FTP SSH SSL TLS
VPN VLAN subnet firewall router switch hub
server servers rack racks datacentre datacenter
virtualisation virtualization VM hypervisor container containerisation
Docker Kubernetes microservice microservices
cloud multi-cloud hybrid-cloud on-premises on-prem
AWS Azure GCP CDN
CPU GPU RAM SSD HDD NVMe RAID
LAN WAN MAN WLAN WiFi Ethernet PoE
SNMP syslog NTP LDAP Active-Directory
bandwidth latency throughput uptime downtime
redundancy failover load-balancer
backup backups disaster-recovery RPO RTO
cybersecurity malware ransomware phishing encryption
firmware software hardware middleware
API endpoint webhook callback
frontend backend fullstack DevOps CI CD pipeline
database SQL NoSQL MongoDB PostgreSQL MySQL
Git GitHub repository deployment staging production
agile scrum kanban sprint retrospective
UX UI wireframe prototype mockup
responsive SPA PWA SEO accessibility WCAG
JavaScript TypeScript Python Java React Angular Vue Node
HTML CSS Tailwind Bootstrap
Linux Windows macOS Ubuntu Debian
CAD CAM BIM Revit AutoCAD SolidWorks
FEA CFD ANSYS MATLAB Simulink
PLC SCADA DCS RTU HMI
ISO IEC ANSI BS EN DIN ASTM
kPa MPa bar mbar mmHg atm
Celsius Fahrenheit Kelvin
ampere volt watt ohm farad henry
hertz decibel lumen lux candela
newton pascal joule calorie kilocalorie
metre meter centimetre millimetre kilometre
litre liter millilitre gallon
kilogram gram milligram tonne
nanometre micrometre micrometer micron
torque RPM horsepower
tensile compressive shear torsion fatigue
stress strain modulus elasticity plasticity
alloy stainless aluminium titanium copper
polymer composite ceramic refractory
weld welding brazing soldering riveting
CNC lathe milling drilling grinding
tolerance clearance interference press-fit
bearing bearings bushing gasket seal O-ring
gearbox actuator servo stepper motor
PV photovoltaic inverter solar
transformer switchgear breaker contactor
earthing grounding bonding
schematic diagram wiring loom harness
single-phase three-phase
overcurrent overvoltage surge
LED OLED LCD plasma CRT
fibre-optic fiber-optic transceiver modem
oscilloscope multimeter clamp-meter
PCB SMD THT solder flux
IoT MQTT Zigbee Bluetooth NFC RFID GPS
embedded microcontroller Arduino Raspberry-Pi
AI ML deep-learning neural-network
algorithm heuristic optimisation optimization
simulation modelling modeling
commissioning handover punchlist snagging
specification specifications datasheet datasheets
procurement tender RFP RFQ submittal
BOQ BOM EPC EPCM
Gantt milestone deliverable
stakeholder subcontractor contractor
compliance audit inspection
risk-assessment method-statement RAMS
COSHH PPE LOTO lockout tagout
SDS MSDS hazardous flammable combustible
ventilate ventilated pressurised pressurized
dehumidification humidification
condensation evaporation sublimation
exothermic endothermic
viscosity density specific-gravity
conductivity resistivity impedance
capacitance inductance reactance
photovoltaics biomass geothermal
cogeneration trigeneration CHP
heat-pump ground-source air-source
sustainability LEED BREEAM WELL Passivhaus
carbon-footprint lifecycle LCA
emissions decarbonisation net-zero

DX direct-expansion split-system multi-split mini-split
ductless cassette ceiling-mounted floor-mounted wall-mounted
air-curtain air-handler makeup-air-unit MAU DOAS
dedicated-outdoor-air-system energy-recovery ERV HRV
heat-exchanger plate-exchanger shell-and-tube
cooling-tower evaporative wet-bulb dry-bulb dew-point
superheat subcooling charge refrigerant-charge
R-410A R-32 R-134a R-404A R-407C R-290 R-744
compressor-oil POE PAG mineral-oil
crankcase suction discharge liquid-line
sight-glass filter-drier expansion-valve TXV EEV
capillary metering orifice
defrost hot-gas reversing-valve four-way
head-pressure suction-pressure discharge-temperature
subcool superheat-setting
airflow cfm l/s m3/h pascals inches-wg
duct-sizing friction-rate equal-friction static-regain
rectangular round oval flex-duct spiral-duct
turning-vane splitter fire-damper smoke-damper
backdraft-damper motorised-damper
supply-air return-air exhaust-air outside-air mixed-air
face-velocity coil-velocity bypass-factor
sensible-heat latent-heat total-heat
SHR sensible-heat-ratio
tonnage ton tons-of-refrigeration
hydronic chilled-water hot-water
primary-secondary variable-primary constant-flow variable-flow
differential-pressure two-way three-way butterfly ball globe gate
strainer check-valve pressure-relief PRV expansion-tank
buffer-tank thermal-storage ice-storage
glycol-concentration freeze-protection
water-treatment chemical-treatment blowdown conductivity-meter
VSD variable-speed-drive soft-starter star-delta DOL
motor-starter overload thermal-overload
kW-rating FLA RLA LRA power-factor
single-speed two-speed multi-speed EC-motor ECM
bearing-replacement shaft-alignment vibration-analysis
ultrasonic infrared thermography
predictive-maintenance preventive-maintenance corrective-maintenance
MTBF MTTR availability reliability
work-order preventive-schedule PM-schedule
spare-parts inventory consumables
refrigerant-leak leak-detection nitrogen-pressure-test
vacuum-pump micron-gauge manifold-gauge
brazing nitrogen-purge
start-up pre-commissioning functional-testing
TAB testing-adjusting-balancing
IAQ-audit CO2-monitoring VOC-monitoring
particulate-count clean-room ISO-class
positive-pressure negative-pressure neutral-pressure
air-change ACH ventilation-rate
ASHRAE-62.1 ASHRAE-90.1 ASHRAE-55 ASHRAE-170
EN-16798 EN-13779 EN-14511 EN-12102
title-24 IECC energy-code building-code
mechanical-code plumbing-code electrical-code fire-code
sprinkler fire-suppression FM-200 Novec CO2-suppression
smoke-detector heat-detector flame-detector
fire-alarm pull-station annunciator
emergency-generator UPS battery-backup
automatic-transfer-switch ATS bypass-switch
power-distribution switchboard panelboard busway
circuit-breaker MCB MCCB RCCB RCBO RCD
cable-tray conduit raceway wireway
power-cable control-cable shielded unshielded
PVC XLPE LSZH armoured-cable
current-transformer CT potential-transformer PT
power-meter energy-meter BTU-meter
flow-sensor pressure-sensor temperature-sensor humidity-sensor
CO2-sensor occupancy-sensor motion-sensor light-sensor
DDC-controller programmable-controller
analog-input analog-output digital-input digital-output
AI AO DI DO
4-20mA 0-10V Modbus-RTU Modbus-TCP BACnet-IP BACnet-MSTP
trend-log alarm-management schedule-management
setpoint-reset demand-controlled-ventilation DCV
optimal-start night-setback economiser-mode free-cooling
enthalpy-control differential-enthalpy dry-bulb-economiser
staging sequencing lead-lag rotation
PID-loop proportional integral derivative tuning
deadband-control floating-point-control
dashboard visualisation KPI energy-KPI
normalised-consumption energy-use-intensity EUI
degree-days HDD CDD base-temperature
benchmarking energy-audit utility-bill regression-analysis

CAD-drawing 2D 3D BIM-model LOD LOI
Revit-family AutoCAD-block layer-standard
clash-detection coordination federated-model
IFC COBie asset-register O&M-manual
as-built record-drawing shop-drawing
MEP mechanical electrical plumbing
riser-diagram schematic single-line-diagram
piping-isometric P&ID flow-diagram
equipment-schedule valve-schedule duct-schedule

ethernet switch router managed-switch PoE-switch
access-point SSID WPA3 802.1X RADIUS
VLAN-tagging trunk-port access-port
spanning-tree LACP link-aggregation
QoS DSCP CoS traffic-shaping
OSPF BGP MPLS SD-WAN
packet-capture Wireshark tcpdump netflow
IPAM DCIM patch-panel fibre-patch
singlemode multimode OM3 OM4 OS2
SFP SFP+ QSFP transceiver DAC
10GbE 25GbE 40GbE 100GbE
iSCSI NFS SMB CIFS SAN NAS
RAID-0 RAID-1 RAID-5 RAID-6 RAID-10
hot-spare rebuild stripe mirror parity
deduplication compression thin-provisioning
snapshot replication async-replication sync-replication
VMware ESXi vCenter vSphere
Hyper-V KVM Proxmox
Terraform Ansible Puppet Chef
CI-CD Jenkins GitLab-CI GitHub-Actions Azure-DevOps
artifact-registry container-registry
Helm Kubernetes-namespace pod deployment service ingress
ConfigMap Secret PersistentVolume StatefulSet DaemonSet
service-mesh Istio Envoy sidecar
observability Prometheus Grafana Loki Tempo
tracing span trace-id correlation-id
APM New-Relic Datadog Splunk ELK Elasticsearch Kibana
SLA SLO SLI error-budget
incident-response runbook post-mortem blameless
change-management ITIL-v4 problem-management
capacity-planning autoscaling horizontal-scaling vertical-scaling
blue-green canary rolling-update feature-flag
OAuth2 OIDC SAML SSO MFA TOTP FIDO2
JWT access-token refresh-token scope claim
RBAC ABAC least-privilege zero-trust
WAF DDoS IDS IPS SIEM SOC
vulnerability-scan penetration-test CVE patch-management
TLS-1.3 certificate-authority PKI X.509
HSM key-management encryption-at-rest encryption-in-transit
GDPR CCPA HIPAA SOC2 ISO-27001 PCI-DSS

Arduino ESP32 STM32 ARM Cortex RISC-V FPGA
GPIO I2C SPI UART CAN RS-485 RS-232
PWM ADC DAC interrupt DMA
bootloader firmware OTA-update
edge-computing fog-computing gateway
LoRa LoRaWAN Sigfox NB-IoT LTE-M 5G
digital-twin time-series-database InfluxDB TimescaleDB
SCADA-system OPC-UA historian tag-database
PLC-programming ladder-logic function-block structured-text
sequential-function-chart instruction-list
motion-control servo-drive stepper-drive
encoder resolver feedback-loop closed-loop open-loop
robotics cobot AGV AMR pick-and-place
machine-vision barcode QR-code RFID-tag NFC-tag
3D-printing additive-manufacturing FDM SLA SLS
CNC-machining turning boring reaming tapping threading
surface-finish Ra roughness flatness roundness
CMM coordinate-measuring-machine GD&T
tolerance-stack-up worst-case statistical
lean six-sigma kaizen kanban 5S FMEA
root-cause-analysis fishbone Pareto 8D
OEE throughput cycle-time takt-time
SPC control-chart Cpk Ppk
ERP MES MRP WMS TMS PLM PDM
CMMS asset-management work-order-system
reliability-centered-maintenance RCM
total-productive-maintenance TPM
`;

export const TECH_WORDS = new Set(
  RAW_TECH.split(/\s+/)
    .map(w => w.trim())
    .filter(w => w.length > 0)
);

// Case-insensitive check
export function isTechWord(word: string): boolean {
  if (TECH_WORDS.has(word)) return true;
  if (TECH_WORDS.has(word.toLowerCase())) return true;
  if (TECH_WORDS.has(word.toUpperCase())) return true;
  return false;
}

// ─── User Technical Dictionary (localStorage) ───

const USER_TECH_KEY = 'gragazin-user-tech-dict';

class UserTechDictionary {
  private words: Set<string>;

  constructor() {
    try {
      const raw = localStorage.getItem(USER_TECH_KEY);
      this.words = new Set(raw ? JSON.parse(raw) : []);
    } catch {
      this.words = new Set();
    }
  }

  private persist() {
    localStorage.setItem(USER_TECH_KEY, JSON.stringify([...this.words].sort()));
  }

  has(word: string): boolean {
    return this.words.has(word.toLowerCase());
  }

  add(word: string) {
    const lower = word.toLowerCase().trim();
    if (lower) { this.words.add(lower); this.persist(); }
  }

  remove(word: string) {
    this.words.delete(word.toLowerCase());
    this.persist();
  }

  getWords(): string[] { return [...this.words].sort(); }
  getCount(): number { return this.words.size; }

  clear() {
    this.words.clear();
    localStorage.removeItem(USER_TECH_KEY);
  }

  exportJSON(): string {
    return JSON.stringify({ version: 1, words: this.getWords() }, null, 2);
  }

  importJSON(json: string): number {
    const data = JSON.parse(json);
    const list: string[] = Array.isArray(data) ? data : data.words || [];
    let added = 0;
    for (const w of list) {
      const l = (typeof w === 'string') ? w.toLowerCase().trim() : '';
      if (l && !this.words.has(l)) { this.words.add(l); added++; }
    }
    if (added) this.persist();
    return added;
  }
}

export const userTechDict = new UserTechDictionary();
