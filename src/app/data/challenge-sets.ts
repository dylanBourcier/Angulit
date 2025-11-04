// Challenge model and v1 static sets (A/B/C)

export type ChallengeType = 'image-grid' | 'math' | 'text';

export interface ImageGridPayload {
	images: string[]; // 9 URLs (3x3 grid suggested)
	targetLabel: string; // e.g., 'bridge'
	solution: number[]; // indexes of correct tiles
	shuffle?: boolean; // if true, randomize image order per session and remap solution
}

export interface MathPayload {
	expression: string; // e.g., '12 - 5'
	expected: number; // expected numeric result
	tolerance?: number; // optional tolerance (defaults to 0)
	// Optional randomization config; when present, expression/expected can be generated per session
	random?: RandomMathConfig;
}

export interface TextPayload {
	expected: string; // expected text
	caseInsensitive?: boolean; // default true in v1 for convenience
	pattern?: string; // optional regex string (unused in v1)
}

export type ChallengePayload = ImageGridPayload | MathPayload | TextPayload;

export interface Challenge<T extends ChallengePayload = ChallengePayload> {
	id: string;
	type: ChallengeType;
	prompt: string;
	payload: T;
	hint?: string;
	weight?: number;
}

export interface ChallengeSet {
	id: string;
	title: string;
	challenges: Challenge[];
}

export interface RandomMathConfig {
	min: number; // inclusive
	max: number; // inclusive
	ops: Array<'+' | '-' | '*' | '/'>;
	integersOnly?: boolean; // if true, avoid fractional results for division; default true
	nonNegative?: boolean; // if true, ensure subtraction yields >= 0
	tablesUpTo?: number; // for division (and optionally multiplication), limit factors to an easy table (default 12)
	multiplyTablesUpTo?: number; // for multiplication, limit factors to an easy table (default same as tablesUpTo or 12)
}

// Local assets helper: expects files under public/captcha/<category>/<base>-1.jpg..-9.jpg
function nineLocal(category: string, base: string): string[] {
	return Array.from({ length: 9 }, (_, i) => `/captcha/${category}/${base}-${i}.jpg`);
}

export const CHALLENGE_SETS: ChallengeSet[] = [
	{
		id: 'A',
		title: 'Set A',
		challenges: [
			{
				id: 'A1',
				type: 'image-grid',
				prompt: 'Select all images with bridges',
				payload: {
					images: nineLocal('bridges', 'bridge'),
					targetLabel: 'bridge',
					solution: [1, 4, 7],
					shuffle: true,
				} as ImageGridPayload,
			},
			{
				id: 'A2',
				type: 'math',
				prompt: 'Solve the problem',
				payload: {
					expression: '0+0',
					expected: 0,
					tolerance: 0,
					random: {
						min: 1,
						max: 20,
						ops: ['+', '-', '*', '/'],
						integersOnly: true,
						nonNegative: true,
						tablesUpTo: 10,
						multiplyTablesUpTo: 10,
					},
				} as MathPayload,
			},
			{
				id: 'A3',
				type: 'text',
				prompt: 'Type the word: Orchid',
				payload: {
					expected: 'Orchid',
					caseInsensitive: true,
				} as TextPayload,
			},
		],
	},
	{
		id: 'B',
		title: 'Set B',
		challenges: [
			{
				id: 'B1',
				type: 'text',
				prompt: 'Type the word: Nebula',
				payload: {
					expected: 'Nebula',
					caseInsensitive: true,
				} as TextPayload,
			},
			{
				id: 'B2',
				type: 'image-grid',
				prompt: 'Select all images with cars',
				payload: {
					images: nineLocal('cars', 'car'),
					targetLabel: 'car',
					solution: [0, 5],
					shuffle: true,
				} as ImageGridPayload,
			},
			{
				id: 'B3',
				type: 'math',
				prompt: 'Solve the problem',
				payload: {
					expression: '0+0',
					expected: 0,
					tolerance: 0,
					random: {
						min: 1,
						max: 20,
						ops: ['+', '-', '*', '/'],
						integersOnly: true,
						nonNegative: true,
						tablesUpTo: 10,
						multiplyTablesUpTo: 10,
					},
				} as MathPayload,
			},
		],
	},
	{
		id: 'C',
		title: 'Set C',
		challenges: [
			{
				id: 'C1',
				type: 'math',
				prompt: 'Solve the problem',
				payload: {
					expression: '0+0',
					expected: 0,
					tolerance: 0,
					random: {
						min: 1,
						max: 20,
						ops: ['+', '-', '*', '/'],
						integersOnly: true,
						nonNegative: true,
						tablesUpTo: 10,
						multiplyTablesUpTo: 10,
					},
				} as MathPayload,
			},
			{
				id: 'C2',
				type: 'image-grid',
				prompt: 'Select all images with bicycles',
				payload: {
					images: nineLocal('bicycles', 'bicycle'),
					targetLabel: 'bicycle',
					solution: [2, 3, 6, 8],
					shuffle: true,
				} as ImageGridPayload,
			},
			{
				id: 'C3',
				type: 'text',
				prompt: 'Type the word: Cosmos',
				payload: {
					expected: 'Cosmos',
					caseInsensitive: true,
				} as TextPayload,
			},
		],
	},
];

export function getSetById(id: string): ChallengeSet | undefined {
	return CHALLENGE_SETS.find((s) => s.id === id);
}

export function getRandomSet(): ChallengeSet {
	return CHALLENGE_SETS[Math.floor(Math.random() * CHALLENGE_SETS.length)];
}

