<template>
  <svg class="harbor" viewBox="0 0 500 160" fill="none" aria-hidden="true">
    <circle cx="352" cy="66" r="39" fill="var(--gold)" opacity=".68" />
    <g stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
      <path
        opacity=".45"
        d="M24 123h455m-406 6h182m39 0h145M130 137h75m33 0h108m28 0h94M191 144h71m30 0h80m-119 7h62"
      />
      <path
        opacity=".52"
        d="M68 119v-13h22V94h16v25m6 0V88h7V76h12v12h6v31m6 0v-16h31v16m51 0v-18h16v18m7 0V96h11v23m142 0v-16h24v16m5 0V89h14v30m7 0v-18h25v18"
      />
      <path d="M4 109Q104 108 195 88T496 88M5 113Q104 112 195 92T496 92" stroke-width="3" />
      <path
        v-for="n in 9"
        :key="n"
        :d="
          'M201 ' +
          (21 + n * 5) +
          ' L' +
          (199 - n * 13) +
          ' ' +
          (87 + n * 2.3) +
          ' M204 ' +
          (21 + n * 5) +
          ' L' +
          (207 + n * 13) +
          ' ' +
          (84 - n * 1.1)
        "
        opacity=".8"
      />
      <path
        d="M195 122l5-105h4l6 105m-12-26h9M63 112v10m49-15v15m185-42v42m64-43v43m92-35v35"
        stroke-width="3"
      />
      <path
        d="M376 80V40l-8-10h11l10 10v41m-28-39h53l33-22m-83 26h50l33-26m-69 10 36 12m-26-2-12 28m12-11-12 21m42-38v15m-2 0h4"
      />
      <path d="M307 109h85l-14 11h-65z" fill="currentColor" />
      <path
        d="M318 109v-9h17v9m-14-9v-6h9v6m9 9v-6h35v6M255 30q6-3 11 2 4-6 11-6m4 17q5-2 8 2 4-5 8-4"
      />
    </g>
  </svg>
</template>
