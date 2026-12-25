import {forwardToWorker} from '../src/vercel-adapter.mjs';

export default {
  fetch(request) {
    return forwardToWorker(request, '/api/enquiries');
  }
};
