import { inject } from '@angular/core';
import { HttpLink } from 'apollo-angular/http';
import { ApolloLink, InMemoryCache } from '@apollo/client/core';
import { setContext } from '@apollo/client/link/context';
import { provideNamedApollo } from 'apollo-angular';
import { environment } from '../../environments/environment';

function createEmpresarialLink(): ApolloLink {
  const httpLink = inject(HttpLink);
  const auth = setContext((_, { headers }) => {
    const token = localStorage.getItem('erp_token');
    if (!token) {
      return { headers };
    }
    return {
      headers: {
        ...headers,
        Authorization: `Bearer ${token}`,
      },
    };
  });
  return ApolloLink.from([
    auth,
    httpLink.create({ uri: environment.empresarialGraphql }),
  ]);
}

import UploadHttpLink from 'apollo-upload-client/UploadHttpLink.mjs';

function createHurtosLink(): ApolloLink {
  return new UploadHttpLink({
    uri: environment.hurtosGraphql,
    headers: { 'Apollo-Require-Preflight': 'true' },
  }) as unknown as ApolloLink;
}

export function apolloNamedOptionsFactory() {
  return {
    default: {
      link: createEmpresarialLink(),
      cache: new InMemoryCache(),
    },
    hurtos: {
      link: createHurtosLink(),
      cache: new InMemoryCache(),
      defaultOptions: {
        watchQuery: { fetchPolicy: 'cache-and-network' as const },
        query: { fetchPolicy: 'network-only' as const },
      },
    },
  };
}

export const graphqlProvider = provideNamedApollo(apolloNamedOptionsFactory);

/** Cliente Apollo del backend ERP Hurtos. */
export function hurtosApollo(apollo: import('apollo-angular').Apollo) {
  return apollo.use('hurtos');
}
