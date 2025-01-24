import {inject, lifeCycleObserver, LifeCycleObserver} from '@loopback/core';
import {juggler} from '@loopback/repository';

const config = {
  name: 'postgresacolcti',
  connector: 'postgresql',
  url: '',
  host: '127.0.0.1',
  port: 5432,
  user: 'postgres',
  password: '101299Jack',
  database: 'CONTACTOSACOLCTI'
};

// Observe application's life cycle to disconnect the datasource when
// application is stopped. This allows the application to be shut down
// gracefully. The `stop()` method is inherited from `juggler.DataSource`.
// Learn more at https://loopback.io/doc/en/lb4/Life-cycle.html
@lifeCycleObserver('datasource')
export class PostgresacolctiDataSource extends juggler.DataSource
  implements LifeCycleObserver {
  static dataSourceName = 'postgresacolcti';
  static readonly defaultConfig = config;

  constructor(
    @inject('datasources.config.postgresacolcti', {optional: true})
    dsConfig: object = config,
  ) {
    super(dsConfig);
  }
}
