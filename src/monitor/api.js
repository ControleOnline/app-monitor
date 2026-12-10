// Monitor API (api-monitor /monitor/*) through the api client of ui-common: same session of the ui-login
// (API-TOKEN), same App-Domain and entry point (API_ENTRYPOINT) as every CO module.
import {api as coApi} from '@controleonline/ui-common/src/api';

export class ApiError extends Error {
  constructor(error) {
    const body = error?.body || {};
    const errors = body.errors || null;
    super(errors ? Object.values(errors).flat().join(' ') : body.detail || body.message || error?.message || 'Erro');
    this.status = error?.status;
    this.errors = errors || {};
  }
}

const request = (method, path, body) =>
  coApi
    .fetch(path, {method, ...(body === undefined ? {} : {body})})
    .catch(error => {
      throw new ApiError(error);
    });

export const api = {
  get: path => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body ?? {}),
  del: path => request('DELETE', path),
};
