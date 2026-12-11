import { filterNeighborhoods, nearestNeighborhood, type Neighborhood } from './snap';

const places: Neighborhood[] = [
  {
    id: 'santa-monica',
    name: 'Santa Monica',
    metro: 'los-angeles',
    city: 'Los Angeles',
    lat: 34.0195,
    lng: -118.4912,
  },
  {
    id: 'westwood',
    name: 'Westwood',
    metro: 'los-angeles',
    city: 'Los Angeles',
    lat: 34.0635,
    lng: -118.4456,
  },
  {
    id: 'venice',
    name: 'Venice',
    metro: 'los-angeles',
    city: 'Los Angeles',
    lat: 33.985,
    lng: -118.4695,
  },
];

describe('neighborhood snap', () => {
  test('Sawtelle is closer to Westwood than Santa Monica', () => {
    const nearest = nearestNeighborhood(places, 34.0394, -118.4456);
    expect(nearest?.neighborhood.id).toBe('westwood');
    expect(nearest?.miles).toBeLessThan(5);
  });

  test('filters the catalog and leaves unknown names for geocoding', () => {
    expect(filterNeighborhoods(places, 'santa').map((place) => place.id)).toEqual([
      'santa-monica',
    ]);
    expect(filterNeighborhoods(places, 'sawtelle')).toEqual([]);
  });
});
