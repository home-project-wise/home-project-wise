import { getPrices } from './src/engine.js';
import { createMockProvider } from './src/providers/mock.js';

const [material = 'portland-cement', zip = '94101'] = process.argv.slice(2);
const result = await getPrices({ material, zip }, { providers: [createMockProvider()], mode: 'mock' });
console.log(JSON.stringify(result, null, 2));
