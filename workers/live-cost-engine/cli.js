import { getPrices } from './src/engine.js';
import { createMockProvider, createMockLocator } from './src/providers/mock.js';

const [material = 'portland-cement', zip = '94101', scope = 'national'] = process.argv.slice(2);
const result = await getPrices({ material, zip, scope }, { providers: [createMockProvider()], mode: 'mock', locator: createMockLocator() });
console.log(JSON.stringify(result, null, 2));
