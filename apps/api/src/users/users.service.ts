import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BodyweightEntryEntity } from './entities/bodyweight-entry.entity';
import { UserProfileEntity } from './entities/user-profile.entity';
import { CreateBodyweightDto } from './dto/create-bodyweight.dto';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

export interface ProfileResponse {
  id: string;
  heightCm: number | null;
  age: number | null;
  gender: string | null;
  activityLevel: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BodyweightEntryResponse {
  id: string;
  weightKg: number;
  date: string;
  notes: string | null;
  createdAt: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserProfileEntity)
    private readonly userProfileRepository: Repository<UserProfileEntity>,
    @InjectRepository(BodyweightEntryEntity)
    private readonly bodyweightEntryRepository: Repository<BodyweightEntryEntity>
  ) {}

  async createOrUpdateProfile(dto: CreateProfileDto): Promise<ProfileResponse> {
    // For MVP, we use a singleton profile (single user app)
    // Get existing profile or create new one
    const profiles = await this.userProfileRepository.find({
      order: { createdAt: 'ASC' },
      take: 1
    });
    let profile = profiles[0];

    if (profile) {
      // Update existing
      if (dto.heightCm !== undefined) profile.heightCm = dto.heightCm ?? null;
      if (dto.age !== undefined) profile.age = dto.age ?? null;
      if (dto.gender !== undefined) profile.gender = dto.gender ?? null;
      if (dto.activityLevel !== undefined) profile.activityLevel = dto.activityLevel ?? null;
    } else {
      // Create new
      profile = this.userProfileRepository.create({
        heightCm: dto.heightCm ?? null,
        age: dto.age ?? null,
        gender: dto.gender ?? null,
        activityLevel: dto.activityLevel ?? null
      });
    }

    const saved = await this.userProfileRepository.save(profile);

    return this.mapProfileToResponse(saved);
  }

  async getProfile(): Promise<ProfileResponse | null> {
    const profiles = await this.userProfileRepository.find({
      order: { createdAt: 'ASC' },
      take: 1
    });
    const profile = profiles[0];

    if (!profile) {
      return null;
    }

    return this.mapProfileToResponse(profile);
  }

  async addBodyweightEntry(dto: CreateBodyweightDto): Promise<BodyweightEntryResponse> {
    // Get or create user profile
    const profiles = await this.userProfileRepository.find({
      order: { createdAt: 'ASC' },
      take: 1
    });
    let profile = profiles[0];

    if (!profile) {
      // Auto-create profile if none exists
      profile = this.userProfileRepository.create({});
      await this.userProfileRepository.save(profile);
    }

    const entry = this.bodyweightEntryRepository.create({
      userId: profile.id,
      weightKg: dto.weightKg,
      date: new Date(dto.date),
      notes: dto.notes?.trim() ? dto.notes.trim() : null
    });

    const saved = await this.bodyweightEntryRepository.save(entry);

    return this.mapBodyweightToResponse(saved);
  }

  async getBodyweightHistory(limit: number = 7): Promise<BodyweightEntryResponse[]> {
    const profiles = await this.userProfileRepository.find({
      order: { createdAt: 'ASC' },
      take: 1
    });
    const profile = profiles[0];

    if (!profile) {
      return [];
    }

    const entries = await this.bodyweightEntryRepository.find({
      where: { userId: profile.id },
      order: { date: 'DESC', id: 'DESC' },
      take: limit
    });

    return entries.map(entry => this.mapBodyweightToResponse(entry));
  }

  private mapProfileToResponse(profile: UserProfileEntity): ProfileResponse {
    return {
      id: profile.id,
      heightCm: profile.heightCm,
      age: profile.age,
      gender: profile.gender,
      activityLevel: profile.activityLevel,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString()
    };
  }

  private mapBodyweightToResponse(entry: BodyweightEntryEntity): BodyweightEntryResponse {
    return {
      id: entry.id,
      weightKg: entry.weightKg,
      date: entry.date instanceof Date ? entry.date.toISOString().split('T')[0] : entry.date,
      notes: entry.notes,
      createdAt: entry.createdAt.toISOString()
    };
  }
}
