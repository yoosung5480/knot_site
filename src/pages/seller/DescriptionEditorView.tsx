import type { SellerModel } from "./useSeller";
import { assetUrl } from "../../lib/format";
import styles from "./Seller.module.css";
import controls from "../../styles/Controls.module.css";

export function DescriptionEditorView({ model }: { model: SellerModel }) {
  return (
    <section className={styles.panel}>
      <h2>02　작품 이야기</h2>
      <p className={controls.help}>
        사진과 글을 원하는 순서로 추가해 주세요. 이 순서 그대로 상세페이지에
        표시됩니다.
      </p>
      {model.form.blocks.map((block, index) => (
        <div key={block.id} className={styles.block}>
          <div className={styles.blockHeading}>
            <strong>
              {block.type === "text" ? "글" : "사진"} {index + 1}
            </strong>
            <button
              type="button"
              disabled={index === 0}
              onClick={() => model.moveBlock(block.id, -1)}
              aria-label="블록 위로 이동"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={index === model.form.blocks.length - 1}
              onClick={() => model.moveBlock(block.id, 1)}
              aria-label="블록 아래로 이동"
            >
              ↓
            </button>
            <button type="button" onClick={() => model.removeBlock(block.id)}>
              삭제
            </button>
          </div>
          {block.type === "text" ? (
            <textarea
              className={controls.input}
              aria-label={`작품 설명 ${index + 1}`}
              value={block.content}
              onChange={(event) =>
                model.updateBlock(block.id, event.target.value)
              }
              placeholder="작품에 담긴 이야기를 들려주세요."
            />
          ) : (
            <div>
              {block.content && (
                <img
                  className={styles.blockImage}
                  src={assetUrl(block.content)}
                  alt="상세 이미지 미리보기"
                />
              )}
              <input
                className={styles.fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={`상세 이미지 ${index + 1}`}
                disabled={model.imageTasks > 0}
                onChange={(event) =>
                  model.uploadImage(event.target.files?.[0], block.id)
                }
              />
            </div>
          )}
        </div>
      ))}
      <div className={controls.row}>
        <button
          type="button"
          className={controls.button}
          onClick={() => model.addBlock("image")}
        >
          ＋ 사진 추가
        </button>
        <button
          type="button"
          className={controls.button}
          onClick={() => model.addBlock("text")}
        >
          ＋ 글 추가
        </button>
      </div>
    </section>
  );
}
