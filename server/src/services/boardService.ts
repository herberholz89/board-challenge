export type BoardRecord = {
  id: string;
  createdAt: Date;
  updatedAt: Date;
};

export type BoardRepository = {
  create: (args: {
    data: Record<string, unknown>;
  }) => Promise<BoardRecord>;
};

export type CreateBoardInput = {
  boardRepository: BoardRepository;
  clientOrigin: string;
};

export function buildBoardShareUrl(boardId: string, clientOrigin: string): string {
  const normalizedOrigin = clientOrigin.endsWith("/")
    ? clientOrigin.slice(0, -1)
    : clientOrigin;
  return new URL(`/boards/${boardId}`, normalizedOrigin).toString();
}

export async function createBoard({
  boardRepository,
  clientOrigin,
}: CreateBoardInput) {
  const record = await boardRepository.create({
    data: {},
  });

  return {
    board: {
      id: record.id,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      shareUrl: buildBoardShareUrl(record.id, clientOrigin),
      notes: [],
    },
  };
}
