import { expect, test } from "vitest";
import { PRIMITIVE_SIZES } from "../src/binary/types/metadata";

test("declares the byte widths of every scalar and vector encoding", () => {
    expect(PRIMITIVE_SIZES).toStrictEqual({
        uint8: 1, int8: 1, bool8: 1,
        uint16: 2, int16: 2,
        uint32: 4, int32: 4, bool32: 4, float32: 4,
        vec2: 8, vec3: 12, packedVec2: 4, packedVec3: 6,
    });
});
