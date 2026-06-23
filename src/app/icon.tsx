import { ImageResponse } from "next/og";

export const size = {
  width: 512,
  height: 512
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          height: "100%",
          width: "100%",
          background:
            "linear-gradient(180deg, rgba(248,250,252,1) 0%, rgba(219,234,254,1) 100%)",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 96
        }}
      >
        <div
          style={{
            display: "flex",
            width: 360,
            height: 360,
            borderRadius: 80,
            background:
              "linear-gradient(160deg, rgba(37,99,235,1) 0%, rgba(30,64,175,1) 100%)",
            alignItems: "center",
            justifyContent: "center",
            color: "#F8FAFC",
            fontSize: 150,
            fontWeight: 900,
            letterSpacing: -12
          }}
        >
          AP
        </div>
      </div>
    ),
    size
  );
}
