import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('metrics')
  async getMetrics(@Query('days') days?: string) {
    const daysInt = days ? parseInt(days, 10) : 7;
    return this.dashboardService.getMetrics(daysInt);
  }

  @Get('weekly-summary')
  async getWeeklySummary() {
    return this.dashboardService.getWeeklySummary();
  }

  @Get('progress')
  async getProgress() {
    return this.dashboardService.getProgress();
  }
}
