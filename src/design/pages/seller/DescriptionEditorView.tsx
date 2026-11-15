import { Fragment, useState } from "react";
import type { DragEvent } from "react";
import type {
  DescriptionBlock,
  SellerModel,
} from "../../../behavior/contracts";
import { StoryView } from "../../components/story/StoryView";
import { assetUrl } from "../../lib/format";
import styles from "./StoryEditor.module.css";
import controls from "../../styles/Controls.module.css";

const DRAG_TYPE = "application/x-knot-story-block";

export function DescriptionEditorView({ model }: { model: SellerModel }) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [previewPage, setPreviewPage] = useState(0);
  const locked = model.saving || model.imageTasks > 0;

  function isStoryDrop(event: DragEvent) {
    return (
      event.dataTransfer.types.includes(DRAG_TYPE) ||
      event.dataTransfer.types.includes("Files")
    );
  }

  function drop(event: DragEvent, index: number) {
    if (!isStoryDrop(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (locked) return;
    const blockId = event.dataTransfer.getData(DRAG_TYPE);
    if (blockId) model.reorderBlock(blockId, index);
    else if (event.dataTransfer.files.length)
      void model.insertImages(Array.from(event.dataTransfer.files), index);
    setDraggingId(null);
    setDropIndex(null);
  }

  function insertionPoint(index: number) {
    return (
      <div
        className={`${styles.insertion} ${dropIndex === index ? styles.dropActive : ""}`}
        onDragOver={(event) => {
          if (!isStoryDrop(event)) return;
          event.preventDefault();
          if (locked) {
            event.dataTransfer.dropEffect = "none";
            return;
          }
          event.dataTransfer.dropEffect = draggingId ? "move" : "copy";
          setDropIndex(index);
        }}
        onDragLeave={(event) => {
          const target = event.relatedTarget;
          if (
            !(target instanceof Node) ||
            !event.currentTarget.contains(target)
          )
            setDropIndex(null);
        }}
        onDrop={(event) => drop(event, index)}
      >
        <span className={styles.insertLabel}>이 위치에</span>
        <button
          type="button"
          disabled={locked}
          onClick={() => model.addBlock("text", index)}
          aria-label={`${index + 1}번째 위치에 글 삽입`}
        >
          ＋ 글
        </button>
        <label
          className={`${styles.photoInsert} ${locked ? styles.disabled : ""}`}
        >
          ＋ 사진
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={locked}
            aria-label={`${index + 1}번째 위치에 사진 삽입`}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              void model.insertImages(files, index);
            }}
          />
        </label>
        <button
          type="button"
          disabled={locked}
          onClick={() => model.addBlock("page-break", index)}
          aria-label={`${index + 1}번째 위치에 새 장 삽입`}
        >
          ＋ 새 장
        </button>
      </div>
    );
  }

  function blockTypeName(type: DescriptionBlock["type"]) {
    return type === "text" ? "글" : type === "image" ? "사진" : "페이지 구분";
  }

  return (
    <section
      className={styles.editor}
      aria-labelledby="story-editor-title"
      onDragOver={(event) => {
        if (isStoryDrop(event)) event.preventDefault();
      }}
      onDrop={(event) => {
        // 삽입 위치 밖에 파일을 놓아도 브라우저가 파일로 이동해 폼을 잃지 않습니다.
        if (isStoryDrop(event)) event.preventDefault();
      }}
    >
      <div className={styles.heading}>
        <div>
          <p className={styles.kicker}>STORY EDITOR</p>
          <h2 id="story-editor-title">02. 작품 이야기</h2>
        </div>
        <button
          type="button"
          className={controls.button}
          onClick={() => setPreview((current) => !current)}
          aria-expanded={preview}
        >
          {preview ? "편집 계속하기" : "이야기 미리보기"}
        </button>
      </div>
      <p className={styles.help}>
        글과 사진을 원하는 위치에 넣어 보세요. ⋮⋮ 손잡이를 끌어 순서를 바꾸거나,
        위·아래 버튼으로 옮길 수 있어요.
      </p>
      <p className={styles.hint}>
        여러 사진을 한 번에 넣을 수 있어요. ‘새 장’으로 이야기를 나누고,
        마지막에 작품 저장을 눌러 주세요.
      </p>
      {preview ? (
        <div className={styles.preview}>
          <StoryView
            pages={model.storyPages}
            activePage={previewPage}
            onPageChange={setPreviewPage}
            title={model.form.name || "작품"}
          />
        </div>
      ) : (
        <fieldset className={styles.canvas} disabled={locked}>
          <legend className={styles.srOnly}>글·사진·페이지 구성</legend>
          {model.form.blocks.map((block, index) => (
            <Fragment key={block.id}>
              {insertionPoint(index)}
              <div
                className={`${styles.block} ${draggingId === block.id ? styles.dragging : ""} ${block.type === "page-break" ? styles.pageBreak : ""}`}
              >
                <div className={styles.toolbar}>
                  <button
                    type="button"
                    className={styles.handle}
                    draggable={!locked}
                    disabled={locked}
                    aria-label={`${index + 1}번째 ${blockTypeName(block.type)} 드래그로 이동`}
                    title="끌어서 순서 바꾸기. 위·아래 버튼으로도 이동할 수 있습니다."
                    onDragStart={(event) => {
                      if (locked) {
                        event.preventDefault();
                        return;
                      }
                      event.dataTransfer.setData(DRAG_TYPE, block.id);
                      event.dataTransfer.effectAllowed = "move";
                      setDraggingId(block.id);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDropIndex(null);
                    }}
                  >
                    ⋮⋮
                  </button>
                  <strong>{blockTypeName(block.type)}</strong>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      onClick={() => model.moveBlock(block.id, -1)}
                      disabled={locked || index === 0}
                      aria-label={`${index + 1}번째 블록 위로 이동`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => model.moveBlock(block.id, 1)}
                      disabled={
                        locked || index === model.form.blocks.length - 1
                      }
                      aria-label={`${index + 1}번째 블록 아래로 이동`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => model.removeBlock(block.id)}
                      disabled={locked}
                      aria-label={`${index + 1}번째 블록 삭제`}
                    >
                      삭제
                    </button>
                  </div>
                </div>
                {block.type === "page-break" ? (
                  <p className={styles.pageBreakText}>
                    여기서 다음 장이 시작됩니다
                  </p>
                ) : (
                  <>
                    <div className={styles.layoutControls}>
                      <label>
                        폭
                        <select
                          value={block.width ?? "full"}
                          onChange={(event) =>
                            model.setBlockLayout(block.id, {
                              width: event.target.value as "full" | "half",
                            })
                          }
                          aria-label={`${index + 1}번째 블록 폭`}
                        >
                          <option value="full">전체</option>
                          <option value="half">절반</option>
                        </select>
                      </label>
                      <label>
                        정렬
                        <select
                          value={block.align ?? "left"}
                          onChange={(event) =>
                            model.setBlockLayout(block.id, {
                              align: event.target.value as
                                "left" | "center" | "right",
                            })
                          }
                          aria-label={`${index + 1}번째 블록 정렬`}
                        >
                          <option value="left">왼쪽</option>
                          <option value="center">가운데</option>
                          <option value="right">오른쪽</option>
                        </select>
                      </label>
                    </div>
                    {block.type === "text" ? (
                      <textarea
                        className={styles.text}
                        value={block.content}
                        onChange={(event) =>
                          model.updateBlock(block.id, event.target.value)
                        }
                        aria-label={`작품 이야기 글 ${index + 1}`}
                        placeholder="이 작품에 담긴 이야기나 전하고 싶은 마음을 적어 주세요."
                      />
                    ) : (
                      <div className={styles.photoBlock}>
                        {block.content && (
                          <img
                            src={assetUrl(block.content)}
                            alt={`이야기 사진 ${index + 1} 미리보기`}
                          />
                        )}
                        <label className={styles.replacePhoto}>
                          사진 {block.content ? "바꾸기" : "선택"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            aria-label={`${index + 1}번째 이야기 사진 바꾸기`}
                            onChange={(event) => {
                              const file = event.currentTarget.files?.[0];
                              event.currentTarget.value = "";
                              void model.uploadImage(file, block.id);
                            }}
                          />
                        </label>
                      </div>
                    )}
                  </>
                )}
              </div>
            </Fragment>
          ))}
          {insertionPoint(model.form.blocks.length)}
          {model.form.blocks.length === 0 && (
            <p className={styles.empty}>
              위에서 글이나 사진을 넣어 첫 이야기를 시작해 보세요.
            </p>
          )}
        </fieldset>
      )}
      {model.imageTasks > 0 && (
        <p className={styles.busy} role="status">
          사진을 준비하고 있어요. 모두 준비되면 이어서 편집할 수 있습니다.
        </p>
      )}
      <p className={styles.storageNote}>
        사진은 이 브라우저에 저장됩니다. 다른 기기에 공개하려면 별도의 작품 게시
        연결이 필요합니다.
      </p>
    </section>
  );
}
