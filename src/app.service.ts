import { Injectable } from '@nestjs/common';
import { fetchWeatherApi } from 'openmeteo';
import { ConfigService } from '@nestjs/config';

export interface UvData {
  daily: {
    uvIndexMax : number[];
    uvIndexClearSkyMax: number[];
  };
  hourly: {
    uvIndex: number[];
    uvIndexClearSky: number[];
  };
}

@Injectable()
export class AppService {

  constructor(private readonly configService: ConfigService) {}

  getKey(): string {
    return this.configService.get<string>('CALL_ME_BOT_API_KEY') ?? '';
  }

  private numberToArray(value: Float32Array | null | undefined): number[] {
    return value ? Array.from(value) : [];
  }
  
  async getUvData(): Promise<UvData> {
    /*
    Sends request to OpenMeteo, retrieves data from response and returns a populated
    data structure.
     */
    const params = {
      latitude: 48.24,
      longitude: 16.34,
      daily: ["uv_index_max", "uv_index_clear_sky_max"],
      hourly: ["uv_index_clear_sky", "uv_index"],
      timezone: "Europe/Berlin",
    };
    
    const url = "https://api.open-meteo.com/v1/forecast";
    const responses = await fetchWeatherApi(url, params);
    const response = responses[0];

    const hourly = response.hourly()!;
    const daily = response.daily()!;

    const retrievedData: UvData = {
        daily: {
        uvIndexMax: this.numberToArray(daily?.variables(0)?.valuesArray()),
        uvIndexClearSkyMax: this.numberToArray(daily?.variables(1)?.valuesArray()),
      },
      hourly: {
        uvIndex: this.numberToArray(hourly?.variables(0)?.valuesArray()),
        uvIndexClearSky: this.numberToArray(hourly?.variables(1)?.valuesArray()),
      },
    };

    return retrievedData;
  }

  evaluateUv(uvData: UvData): string {
    /*
    Evaluates the UV index against the guidelines
    
      UV < 2 -> sunscreen unnecessary
      UV > 2 -> sunscreen necessary
    
    and returns a response accordingly.
    */

    let msg: string;

    switch (true) {
      case uvData.daily.uvIndexMax[0] < 2:
        msg = "UV Index is low";
      case uvData.daily.uvIndexMax[0] < 6:
        msg = "UV Index is moderate";
      case uvData.daily.uvIndexMax[0] < 8:
        msg = "UV Index is high";
      case uvData.daily.uvIndexMax[0] < 11:
        msg = "UV Index is very high";
      default:
        msg = "Unknown";
    }
    return msg;
  }

  async sendMsg(): Promise<void> {
    const data = await this.getUvData();
    let msg = this.evaluateUv(data);
    let apiKey: string = this.getKey();

    let url: string = `https://signal.callmebot.com/signal/send.php?phone=be5c0874-9288-4b19-8428-b0f3c94505fc&apikey=${apiKey}&text=${encodeURIComponent(msg)}`
    const response = await fetch(url, { method: 'GET' });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
  }

  getHello(): string {
    return 'UV-Checker!!';
  }
}
