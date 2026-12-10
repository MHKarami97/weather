import { MetNoProvider } from './met-no.mjs'
import { MeteoblueProvider } from './meteoblue.mjs'
import { OpenMeteoProvider } from './open-meteo.mjs'
import { OpenWeatherProvider } from './openweather.mjs'
import { PirateWeatherProvider } from './pirate-weather.mjs'
import { TomorrowIoProvider } from './tomorrow-io.mjs'
import { WeatherApiProvider } from './weatherapi.mjs'
import { IrimoProvider } from './irimo.mjs'

const PROVIDER_CLASSES = [
  OpenMeteoProvider,
  MetNoProvider,
  OpenWeatherProvider,
  MeteoblueProvider,
  WeatherApiProvider,
  PirateWeatherProvider,
  TomorrowIoProvider,
  IrimoProvider,
]

export const createProviders = (env = process.env) => PROVIDER_CLASSES.map((Provider) => new Provider(env))
