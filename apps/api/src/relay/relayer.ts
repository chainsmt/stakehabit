import { ChannelsClient } from '@openzeppelin/relayer-plugin-channels';
import type { Config } from '../config.js';

/** Sends calls from many accounts and pays their fees. */
export function createRelayer(config: Config): ChannelsClient {
  return new ChannelsClient({
    baseUrl: config.relayerUrl,
    apiKey: config.relayerApiKey,
    timeout: 60_000,
  });
}
