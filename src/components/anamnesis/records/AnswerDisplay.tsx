import { ApplicationMap } from "@/components/anamnesis/application-map/ApplicationMap";
import { readApplicationMap } from "@/components/anamnesis/application-map/application-map";
import { ImageGallery } from "@/components/anamnesis/image-answer/ImageGallery";
import { readImageAnswer } from "@/components/anamnesis/image-answer/image-answer";
import { formatAnswer } from "@/components/anamnesis/records/answer-format";
import { EmptyValue } from "@/components/shared/EmptyValue";
import type { AnamnesisQuestion, AnswerValue } from "@/types/anamnesis";

// Resposta para leitura (ficha e histórico): o mapa de aplicação aparece como
// mapa, as fotos como galeria; os demais tipos, como texto (traço quando não
// há resposta).
export function AnswerDisplay({
  question,
  value,
  idPrefix,
  gallery,
}: {
  question: Pick<AnamnesisQuestion, "type">;
  value: AnswerValue | undefined;
  idPrefix: string;
  /** Ficha e permissão da galeria de fotos (sem isso, as fotos viram texto). */
  gallery?: { clientId: string; anamnesisId: string; canRemove: boolean };
}) {
  if (question.type === "IMAGE" && gallery) {
    const images = readImageAnswer(value);
    if (images?.length) {
      return <ImageGallery images={images} {...gallery} />;
    }
  }
  if (question.type === "APPLICATION_MAP") {
    const points = readApplicationMap(value);
    if (points?.length) {
      return (
        <div className="mt-1 whitespace-normal">
          <ApplicationMap points={points} readOnly idPrefix={idPrefix} />
        </div>
      );
    }
  }
  return (
    <EmptyValue>
      {value !== undefined ? formatAnswer(question, value) : null}
    </EmptyValue>
  );
}
