import { cloudConfig, parseCloudConfig } from '../supabase';

describe('cloud configuration', () => {
  it('is off in this build: no sync settings are set (1.0 has no accounts)', () => {
    expect(cloudConfig()).toBeNull();
  });

  it('stays off when either value is missing', () => {
    expect(parseCloudConfig(undefined, undefined)).toBeNull();
    expect(parseCloudConfig('https://example.test', '')).toBeNull();
    expect(parseCloudConfig('', 'public-anon-key')).toBeNull();
  });

  it('refuses a server that is not reached over HTTPS', () => {
    expect(parseCloudConfig('http://example.test', 'public-anon-key')).toBeNull();
    expect(parseCloudConfig('example.test', 'public-anon-key')).toBeNull();
  });

  it('accepts an HTTPS server and trims the trailing slash', () => {
    expect(parseCloudConfig('https://example.test/', 'public-anon-key')).toEqual({ url: 'https://example.test', anonKey: 'public-anon-key' });
  });
});
