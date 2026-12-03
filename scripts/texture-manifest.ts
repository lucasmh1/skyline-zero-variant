export interface TextureAssetSpec {
  id: string;
  filename: string;
  label: string;
  prompt: string;
  size: number;
}

export const TEXTURE_ASSET_MANIFEST: TextureAssetSpec[] = [
  {
    id: 'facade_glass_azure',
    filename: 'facade_glass_azure.jpg',
    label: 'Azure Glass Curtain Wall Skyscraper',
    size: 512,
    prompt:
      'Seamless tileable 3D game albedo texture, perfectly flat orthographic front elevation view of a luxury futuristic coastal skyscraper glass curtain wall facade. Sparkling turquoise and sky-blue reflective glass window panels arranged in a clean modern grid with bright pearl-white aluminum floor spandrels and slim brushed silver mullions. Crisp bright daylight, completely straight horizontal and vertical lines, zero perspective distortion, no sky, no street, fills entire square frame edge to edge.',
  },
  {
    id: 'facade_luxury_warm',
    filename: 'facade_luxury_warm.jpg',
    label: 'Warm Coastal Travertine & Bronze Tower',
    size: 512,
    prompt:
      'Seamless tileable 3D game albedo texture, perfectly flat orthographic front elevation view of an upscale Miami-inspired luxury coastal residential high-rise facade. Warm sunlit ivory limestone and champagne travertine architectural bands alternating with sleek panoramic turquoise-tinted glass balcony windows and warm bronze metal mullions. Bright sunny daylight, completely straight horizontal and vertical grid lines, zero perspective distortion, no sky, fills entire square frame edge to edge.',
  },
  {
    id: 'facade_tech_cyber',
    filename: 'facade_tech_cyber.jpg',
    label: 'Futuristic Aerospace Silver & Cobalt Tower',
    size: 512,
    prompt:
      'Seamless tileable 3D game albedo texture, perfectly flat orthographic front elevation view of a sleek futuristic aerospace corporate skyscraper facade. Brushed titanium-silver composite cladding panels, deep sapphire-blue panoramic ribbon glass windows, and subtle crisp cyan architectural accent ribs. Bright clean daylight, completely straight horizontal and vertical lines, zero perspective distortion, no sky, fills entire square frame edge to edge.',
  },
  {
    id: 'city_ground_blocks',
    filename: 'city_ground_blocks.jpg',
    label: 'Coastal Metropolis Streets & Green Plazas',
    size: 512,
    prompt:
      'Seamless tileable 3D game ground texture, strictly 90-degree top-down orthographic satellite view of a clean modern sunny coastal city grid. Dark charcoal asphalt multi-lane avenues with crisp white dashed lane lines and crosswalks framing tidy light-gray stone sidewalks, manicured emerald-green city courtyard lawns, and bright landscaped plazas. Bright clear daylight, zero shadows from tall buildings, no perspective tilt, fills entire square frame edge to edge.',
  },
  {
    id: 'coastal_sand_surf',
    filename: 'coastal_sand_surf.jpg',
    label: 'Sunlit Golden Coastal Beach Sand',
    size: 512,
    prompt:
      'Seamless tileable 3D game ground texture, strictly 90-degree top-down orthographic view of clean sunlit golden tropical beach sand with gentle natural wind ripples and fine warm cream-gold sand grains. Bright sunny coastal daylight, uniform even illumination with no dark corners, fills entire square frame edge to edge.',
  },
];
