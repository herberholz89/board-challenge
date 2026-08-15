type BoardCanvasPlaceholderProps = {
  boardId: string;
};

export function BoardCanvasPlaceholder({
  boardId,
}: BoardCanvasPlaceholderProps) {
  return (
    <section className="board-canvas">
      <h2>Board: {boardId}</h2>
      <p>
        Canvas and sticky-note interactions will be added in implementation.
      </p>
    </section>
  );
}
