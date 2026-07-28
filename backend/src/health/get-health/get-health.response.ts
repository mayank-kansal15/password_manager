export class GetHealthResponse {
  status!: 'ok' | 'error';
  database!: 'connected' | 'disconnected';
}
