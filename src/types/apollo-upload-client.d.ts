declare module 'apollo-upload-client' {
  import type { ApolloLink } from '@apollo/client/core';

  export interface UploadLinkOptions {
    uri?: string;
    headers?: Record<string, string>;
  }

  export function createUploadLink(options?: UploadLinkOptions): ApolloLink;
}
