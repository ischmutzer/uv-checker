import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  
  @Get('send-msg')
  async sendMsg(): Promise<{ message: string }> {
    await this.appService.sendMsg();
    return { message: 'Message sent' };
  }
}
