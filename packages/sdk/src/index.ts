// SDK client - placeholder for Phase 7
export interface StorageClientConfig {
  endpoint: string;
  apiKey: string;
  timeout?: number;
}

export interface FileInfo {
  id: string;
  name: string;
  path: string;
  size: number;
  mimeType: string;
  isDirectory: boolean;
  createdAt: string;
  updatedAt: string;
}

export class StorageClient {
  private config: StorageClientConfig;

  constructor(config: StorageClientConfig) {
    this.config = config;
  }

  // Methods will be implemented in Phase 7
}
