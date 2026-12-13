// Two mirrored page stacks with engraved lines and olive branches.
export function Book() {
  return (
    <svg
      aria-hidden="true"
      viewBox="-180 -110 360 140"
      className="book"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      {Array.from({ length: 25 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + (i - 12) * 5 + ")"}
          stroke="#c59955"
          d={"M0 -65V-" + (i % 3 === 0 ? 94 : i % 2 ? 77 : 83)}
        />
      ))}
      <path
        fill="#c59955"
        stroke="none"
        d="M0 -90Q1 -74 10 -73Q1 -72 0 -57Q-1 -72 -10 -73Q-1 -74 0 -90"
      />
      {[1, -1].map((s) => (
        <g key={s} transform={"scale(" + s + " 1)"}>
          <path d="M14 15H150m-40 4h25M53 10Q128 4 142 -54" />
          {Array.from({ length: 6 }, (_, i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (88 + i * 11 - i * i * 0.28) +
                " " +
                (5 - i * 3 - i * i * 1.28) +
                ") rotate(" +
                -i * 9 +
                ") scale(" +
                (1 - i * 0.066) +
                ")"
              }
            >
              <path
                fill="currentColor"
                d="M0 0Q5 -14 -3 -25Q-10 -14 0 0M1 0Q15 -2 26 9Q13 13 1 0"
              />
              <path
                stroke="var(--paper)"
                strokeWidth=".6"
                d="M0 0L-3 -20M1 0L20 7"
              />
            </g>
          ))}
          <path fill="currentColor" d="M0 21L9 20Q30 9 104 8L91 -34L0 -8Z" />
          <path
            fill="var(--paper)"
            strokeWidth="1.6"
            d="M0 17Q32 3 100 4L87 -39Q36 -43 0 -17Z"
          />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              strokeWidth=".8"
              d={
                "M0 " +
                (16 - i * 3) +
                " Q32 " +
                i * -4 +
                " " +
                (98 - i * 1.9) +
                " " +
                (1 - i * 5)
              }
            />
          ))}
          <path
            fill="var(--paper)"
            strokeWidth="2"
            d="M0 13Q34 -12 91 -11L77 -53Q32 -54 0 -24Z"
          />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              strokeWidth=".85"
              d={
                "M7 " +
                (2 - i * 3.1) +
                " Q32 " +
                (-15 - i * 3.6) +
                " " +
                (80 - i * 1.4) +
                " " +
                (-17 - i * 4)
              }
            />
          ))}
          <circle cx="162" cy="-20" r="2" fill="#c59955" stroke="none" />
        </g>
      ))}
    </svg>
  );
}
