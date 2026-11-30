import { commentDefaults } from './001-comment-defaults';
import { workspaceLabels } from './002-labels';
import type { Migration } from './types';

export const MIGRATIONS: Migration[] = [commentDefaults, workspaceLabels];
