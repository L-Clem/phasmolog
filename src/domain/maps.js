// Contract maps, excluding Training. Sources and revision in docs/architecture/DAT-moteur.html.
export const mapLimits = {
  small: {lights:9, raiju:6},
  medium: {lights:8, raiju:8},
  large: {lights:7, raiju:10},
};

export const sites = [
  ['tanglewood', '6 Tanglewood Drive', 'small'],
  ['edgefield', '42 Edgefield Road', 'small'],
  ['ridgeview', '10 Ridgeview Court', 'small'],
  ['diner', "Nell's Diner", 'small'],
  ['grafton', 'Grafton Farmhouse', 'small'],
  ['willow', '13 Willow Street', 'small'],
  ['hope-r', 'Point Hope Restricted', 'small'],
  ['prison-r', 'Prison Restricted', 'small'],
  ['woodwind', 'Camp Woodwind', 'small'],
  ['hope', 'Point Hope', 'medium'],
  ['brownstone-r', 'Brownstone High School Restricted', 'medium'],
  ['bleasdale', 'Bleasdale Farmhouse', 'medium'],
  ['sunny-r', 'Sunny Meadows Restricted', 'medium'],
  ['prison', 'Prison', 'medium'],
  ['maple', 'Maple Lodge Campsite', 'medium'],
  ['brownstone', 'Brownstone High School', 'large'],
  ['sunny', 'Sunny Meadows', 'large'],
].map(([id,name,size]) => ({id,name,size}));

export const siteById = id => sites.find(site => site.id === id);
