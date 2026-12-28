import React from 'react';
import { AnatomicalArchetype } from '../../lib/freeExerciseDb';

interface Props {
  archetype: AnatomicalArchetype;
  primaryMuscle: string;
}

const INK = '#0B1B36';
const ACTIVE = '#2196F3';
const EQUIP = '#AAC4F5';
const EQUIP_DARK = '#5B6E8A';
const SHADOW = '#E3F2FD';

/**
 * Clean 2-stage (Start -> Peak Contraction) flat vector anatomical illustration
 * styled strictly in the FitMaster palette (#0B1B36 ink/shorts, #2196F3 active muscles,
 * #AAC4F5 equipment, #E3F2FD ground shadow) for 100% offline rendering.
 */
export default function AnatomicalFallbackSvg({ archetype, primaryMuscle }: Props) {
  const renderScene = () => {
    switch (archetype) {
      case 'bench_press':
        return (
          <>
            {/* LEFT: Lowered bar on chest */}
            <g transform="translate(30, 20)">
              <ellipse cx="145" cy="215" rx="115" ry="16" fill={SHADOW} />
              {/* Bench */}
              <rect x="65" y="155" width="150" height="14" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <path d="M90 169 L82 212 M195 169 L203 212" stroke={INK} strokeWidth="4" strokeLinecap="round" />
              {/* Lifter lying flat */}
              <circle cx="88" cy="142" r="13" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M77 137 Q88 126 100 136 Q95 130 82 132 Z" fill={INK} />
              {/* Torso + Chest highlight */}
              <path d="M100 140 L165 142 L165 155 L100 155 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M104 139 Q124 134 142 141 L142 153 L104 153 Z" fill={ACTIVE} />
              {/* Shorts & Legs */}
              <path d="M165 142 L195 144 L205 160 L175 160 Z" fill={INK} />
              <path d="M198 154 L218 198 L210 212 L226 212" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M198 154 L218 198" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
              {/* Bent arms holding lowered bar */}
              <path d="M118 145 L108 168 L124 128" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M118 145 L108 168 L124 128" fill="none" stroke={ACTIVE} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              {/* Barbell at chest */}
              <line x1="124" y1="88" x2="124" y2="165" stroke={EQUIP_DARK} strokeWidth="4" />
              <ellipse cx="124" cy="126" rx="14" ry="26" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <circle cx="124" cy="126" r="5" fill={INK} />
            </g>

            {/* RIGHT: Pressed lockout */}
            <g transform="translate(335, 20)">
              <ellipse cx="145" cy="215" rx="115" ry="16" fill={SHADOW} />
              <rect x="65" y="155" width="150" height="14" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <path d="M90 169 L82 212 M195 169 L203 212" stroke={INK} strokeWidth="4" strokeLinecap="round" />
              <circle cx="88" cy="142" r="13" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M77 137 Q88 126 100 136 Q95 130 82 132 Z" fill={INK} />
              <path d="M100 140 L165 142 L165 155 L100 155 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M104 139 Q124 133 142 141 L142 153 L104 153 Z" fill={ACTIVE} />
              <path d="M165 142 L195 144 L205 160 L175 160 Z" fill={INK} />
              <path d="M198 154 L218 198 L210 212 L226 212" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M198 154 L218 198" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
              {/* Straight locked arms */}
              <path d="M118 143 L124 84" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
              <path d="M118 143 L124 84" fill="none" stroke={ACTIVE} strokeWidth="4.5" strokeLinecap="round" />
              <ellipse cx="124" cy="78" rx="14" ry="26" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <circle cx="124" cy="78" r="5" fill={INK} />
            </g>
          </>
        );

      case 'push_up':
        return (
          <>
            {/* LEFT: High Plank Top */}
            <g transform="translate(25, 25)">
              <ellipse cx="145" cy="208" rx="115" ry="15" fill={SHADOW} />
              {/* Rigid body line */}
              <path d="M62 192 L138 150 L205 112" stroke={INK} strokeWidth="14" strokeLinecap="round" fill="none" />
              <path d="M62 192 L138 150 L205 112" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" fill="none" />
              {/* Chest + Shoulder highlight */}
              <path d="M158 138 L205 112" stroke={ACTIVE} strokeWidth="10" strokeLinecap="round" />
              {/* Shorts */}
              <path d="M115 162 L152 142" stroke={INK} strokeWidth="15" strokeLinecap="round" />
              {/* Head */}
              <circle cx="222" cy="100" r="13" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M214 90 Q228 84 234 97 Z" fill={INK} />
              {/* Straight supporting arm */}
              <path d="M202 118 L206 198" stroke={INK} strokeWidth="9" strokeLinecap="round" />
              <path d="M202 118 L206 160" stroke={ACTIVE} strokeWidth="5" strokeLinecap="round" />
              <path d="M206 160 L206 198" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
              {/* Feet */}
              <path d="M58 194 L68 202" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            </g>

            {/* RIGHT: Lowered Bottom Position */}
            <g transform="translate(335, 25)">
              <ellipse cx="145" cy="208" rx="115" ry="15" fill={SHADOW} />
              <path d="M58 194 L138 178 L206 162" stroke={INK} strokeWidth="14" strokeLinecap="round" fill="none" />
              <path d="M58 194 L138 178 L206 162" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" fill="none" />
              <path d="M160 173 L206 162" stroke={ACTIVE} strokeWidth="10" strokeLinecap="round" />
              <path d="M114 183 L152 175" stroke={INK} strokeWidth="15" strokeLinecap="round" />
              <circle cx="224" cy="156" r="13" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M216 146 Q230 140 236 153 Z" fill={INK} />
              {/* Bent elbow */}
              <path d="M198 164 L182 142 L205 198" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M198 164 L182 142" fill="none" stroke={ACTIVE} strokeWidth="5" strokeLinecap="round" />
              <path d="M182 142 L205 198" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
            </g>
          </>
        );

      case 'vertical_pull':
        return (
          <>
            {/* LEFT: Overhead extended lat stretch */}
            <g transform="translate(30, 14)">
              <ellipse cx="140" cy="224" rx="90" ry="14" fill={SHADOW} />
              {/* Overhead bar & cable */}
              <line x1="140" y1="12" x2="140" y2="38" stroke={EQUIP_DARK} strokeWidth="3" />
              <path d="M72 44 L102 36 L178 36 L208 44" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
              {/* Seat */}
              <rect x="112" y="170" width="56" height="12" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <line x1="140" y1="182" x2="140" y2="220" stroke={INK} strokeWidth="4" />
              {/* Legs */}
              <path d="M122 170 L114 218 M158 170 L166 218" stroke={INK} strokeWidth="8" strokeLinecap="round" />
              <path d="M122 170 L114 218 M158 170 L166 218" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              {/* Shorts */}
              <path d="M114 148 L166 148 L170 174 L110 174 Z" fill={INK} />
              {/* Torso rear view with LATS blue */}
              <path d="M108 92 L172 92 L162 150 L118 150 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M111 96 L169 96 L158 145 L142 135 L138 135 L122 145 Z" fill={ACTIVE} />
              {/* Head */}
              <circle cx="140" cy="72" r="14" fill={INK} />
              {/* Arms up to bar */}
              <path d="M110 95 L92 64 L82 44 M170 95 L188 64 L198 44" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M110 95 L92 64 L82 44 M170 95 L188 64 L198 44" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>

            {/* RIGHT: Pulled down peak contraction */}
            <g transform="translate(340, 14)">
              <ellipse cx="140" cy="224" rx="90" ry="14" fill={SHADOW} />
              <line x1="140" y1="12" x2="140" y2="86" stroke={EQUIP_DARK} strokeWidth="3" />
              <rect x="112" y="170" width="56" height="12" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <line x1="140" y1="182" x2="140" y2="220" stroke={INK} strokeWidth="4" />
              <path d="M122 170 L114 218 M158 170 L166 218" stroke={INK} strokeWidth="8" strokeLinecap="round" />
              <path d="M122 170 L114 218 M158 170 L166 218" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              <path d="M114 148 L166 148 L170 174 L110 174 Z" fill={INK} />
              <path d="M106 94 L174 94 L162 150 L118 150 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M108 97 L172 97 L159 147 L142 136 L138 136 L121 147 Z" fill={ACTIVE} />
              <circle cx="140" cy="74" r="14" fill={INK} />
              {/* Bar pulled to collarbone */}
              <path d="M68 94 L100 86 L180 86 L212 94" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
              {/* Elbows driven down */}
              <path d="M108 98 L82 132 L78 94 M172 98 L198 132 L202 94" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M108 98 L82 132 L78 94 M172 98 L198 132 L202 94" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </>
        );

      case 'hip_thrust':
        return (
          <>
            {/* LEFT: Hips lowered */}
            <g transform="translate(20, 20)">
              <ellipse cx="145" cy="212" rx="115" ry="15" fill={SHADOW} />
              {/* Bench behind upper back */}
              <rect x="44" y="138" width="52" height="72" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              {/* Lifter lowered */}
              <circle cx="88" cy="112" r="13" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M77 107 Q89 96 101 107 Z" fill={INK} />
              <path d="M92 128 L136 176 L186 142 L202 204" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M92 128 L136 176 L186 142 L202 204" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              {/* Glutes + Hamstring active highlight */}
              <path d="M126 170 L176 148" stroke={ACTIVE} strokeWidth="12" strokeLinecap="round" />
              {/* Shorts */}
              <circle cx="136" cy="176" r="13" fill={INK} />
              {/* Barbell over hips */}
              <ellipse cx="136" cy="166" rx="18" ry="18" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <circle cx="136" cy="166" r="5" fill={INK} />
            </g>

            {/* RIGHT: Full hip thrust lockout */}
            <g transform="translate(330, 20)">
              <ellipse cx="145" cy="212" rx="115" ry="15" fill={SHADOW} />
              <rect x="44" y="138" width="52" height="72" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <circle cx="76" cy="128" r="13" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M65 123 Q77 112 89 123 Z" fill={INK} />
              <path d="M92 134 L148 134 L196 134 L204 204" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M92 134 L148 134 L196 134 L204 204" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M134 138 L184 138" stroke={ACTIVE} strokeWidth="12" strokeLinecap="round" />
              <rect x="134" y="123" width="28" height="22" rx="6" fill={INK} />
              <ellipse cx="148" cy="124" rx="18" ry="18" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <circle cx="148" cy="124" r="5" fill={INK} />
            </g>
          </>
        );

      case 'bicep_curl':
        return (
          <>
            {/* LEFT: Arms extended holding dumbbells */}
            <g transform="translate(55, 10)">
              <ellipse cx="115" cy="232" rx="68" ry="12" fill={SHADOW} />
              <path d="M98 148 L92 225 M132 148 L138 225" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M98 148 L92 225 M132 148 L138 225" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <path d="M90 128 L140 128 L144 162 L86 162 Z" fill={INK} />
              <path d="M88 68 L142 68 L136 130 L94 130 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <circle cx="115" cy="46" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M102 41 Q115 28 128 41 Z" fill={INK} />
              {/* Arms down with biceps blue */}
              <path d="M88 74 L76 136 M142 74 L154 136" stroke={INK} strokeWidth="10" strokeLinecap="round" />
              <path d="M88 74 L82 106 M142 74 L148 106" stroke={ACTIVE} strokeWidth="6" strokeLinecap="round" />
              <path d="M82 106 L76 136 M148 106 L154 136" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              {/* Dumbbells */}
              <rect x="64" y="132" width="24" height="10" rx="3" fill={EQUIP_DARK} stroke={INK} strokeWidth="2" />
              <rect x="142" y="132" width="24" height="10" rx="3" fill={EQUIP_DARK} stroke={INK} strokeWidth="2" />
            </g>

            {/* RIGHT: Peak curled contraction */}
            <g transform="translate(355, 10)">
              <ellipse cx="115" cy="232" rx="68" ry="12" fill={SHADOW} />
              <path d="M98 148 L92 225 M132 148 L138 225" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M98 148 L92 225 M132 148 L138 225" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <path d="M90 128 L140 128 L144 162 L86 162 Z" fill={INK} />
              <path d="M88 68 L142 68 L136 130 L94 130 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <circle cx="115" cy="46" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M102 41 Q115 28 128 41 Z" fill={INK} />
              {/* Curled arms */}
              <path d="M88 74 L78 108 L86 76 M142 74 L152 108 L144 76" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M88 74 L78 108 M142 74 L152 108" stroke={ACTIVE} strokeWidth="6.5" strokeLinecap="round" />
              <path d="M78 108 L86 76 M152 108 L144 76" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
              <rect x="72" y="68" width="22" height="10" rx="3" fill={EQUIP_DARK} stroke={INK} strokeWidth="2" />
              <rect x="136" y="68" width="22" height="10" rx="3" fill={EQUIP_DARK} stroke={INK} strokeWidth="2" />
            </g>
          </>
        );

      case 'tricep_extension':
        return (
          <>
            {/* LEFT: 90 deg elbows pinned */}
            <g transform="translate(55, 10)">
              <ellipse cx="115" cy="232" rx="70" ry="12" fill={SHADOW} />
              <line x1="168" y1="10" x2="168" y2="96" stroke={EQUIP_DARK} strokeWidth="3" />
              <path d="M102 150 L96 224 M118 150 L126 224" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M102 150 L96 224 M118 150 L126 224" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <rect x="94" y="130" width="34" height="32" rx="6" fill={INK} />
              <rect x="96" y="68" width="30" height="64" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <circle cx="112" cy="46" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M100 40 Q112 28 124 40 Z" fill={INK} />
              <path d="M112 76 L112 110 L162 100" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M108 78 L108 108" stroke={ACTIVE} strokeWidth="6" strokeLinecap="round" />
              <path d="M112 110 L162 100" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              <line x1="158" y1="92" x2="174" y2="108" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            </g>

            {/* RIGHT: Full tricep lockout */}
            <g transform="translate(355, 10)">
              <ellipse cx="115" cy="232" rx="70" ry="12" fill={SHADOW} />
              <line x1="154" y1="10" x2="154" y2="152" stroke={EQUIP_DARK} strokeWidth="3" />
              <path d="M102 150 L96 224 M118 150 L126 224" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M102 150 L96 224 M118 150 L126 224" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <rect x="94" y="130" width="34" height="32" rx="6" fill={INK} />
              <rect x="96" y="68" width="30" height="64" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <circle cx="112" cy="46" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M100 40 Q112 28 124 40 Z" fill={INK} />
              <path d="M112 76 L116 112 L148 152" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M108 78 L112 112" stroke={ACTIVE} strokeWidth="6.5" strokeLinecap="round" />
              <path d="M116 112 L148 152" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              <line x1="142" y1="148" x2="162" y2="158" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            </g>
          </>
        );

      case 'chest_fly':
        return (
          <>
            {/* LEFT: Arms wide open */}
            <g transform="translate(55, 10)">
              <ellipse cx="115" cy="232" rx="72" ry="12" fill={SHADOW} />
              <path d="M98 150 L90 225 M132 150 L140 225" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M98 150 L90 225 M132 150 L140 225" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <path d="M90 128 L140 128 L144 162 L86 162 Z" fill={INK} />
              <path d="M88 68 L142 68 L136 130 L94 130 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M92 73 L138 73 L135 98 L115 94 L95 98 Z" fill={ACTIVE} />
              <circle cx="115" cy="46" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M102 41 Q115 28 128 41 Z" fill={INK} />
              {/* Wide arms */}
              <path d="M88 78 L42 90 M142 78 L188 90" stroke={INK} strokeWidth="9" strokeLinecap="round" />
              <path d="M88 78 L42 90 M142 78 L188 90" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="8" y1="78" x2="40" y2="90" stroke={EQUIP_DARK} strokeWidth="2.5" />
              <line x1="222" y1="78" x2="190" y2="90" stroke={EQUIP_DARK} strokeWidth="2.5" />
            </g>

            {/* RIGHT: Hands squeezed together in front */}
            <g transform="translate(355, 10)">
              <ellipse cx="115" cy="232" rx="72" ry="12" fill={SHADOW} />
              <path d="M98 150 L90 225 M132 150 L140 225" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M98 150 L90 225 M132 150 L140 225" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <path d="M90 128 L140 128 L144 162 L86 162 Z" fill={INK} />
              <path d="M88 68 L142 68 L136 130 L94 130 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M92 73 L138 73 L135 99 L115 94 L95 99 Z" fill={ACTIVE} />
              <circle cx="115" cy="46" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M102 41 Q115 28 128 41 Z" fill={INK} />
              <path d="M88 78 L98 106 L112 104 M142 78 L132 106 L118 104" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M88 78 L98 106 L112 104 M142 78 L132 106 L118 104" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="12" y1="84" x2="112" y2="104" stroke={EQUIP_DARK} strokeWidth="2.5" />
              <line x1="218" y1="84" x2="118" y2="104" stroke={EQUIP_DARK} strokeWidth="2.5" />
            </g>
          </>
        );

      case 'leg_extension':
      case 'leg_curl':
        return (
          <>
            {/* LEFT: Knees bent 90 deg */}
            <g transform="translate(30, 15)">
              <ellipse cx="140" cy="222" rx="100" ry="14" fill={SHADOW} />
              <rect x="75" y="148" width="90" height="14" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <rect x="65" y="88" width="16" height="72" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <path d="M95 162 L95 218 M150 162 L150 218" stroke={INK} strokeWidth="4" />
              <circle cx="98" cy="68" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M86 62 Q98 50 110 62 Z" fill={INK} />
              <path d="M94 86 L98 148 L164 148 L168 208" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M94 86 L98 148 L164 148 L168 208" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M116 144 L158 144" stroke={ACTIVE} strokeWidth="10" strokeLinecap="round" />
              <rect x="88" y="135" width="32" height="22" rx="6" fill={INK} />
              <circle cx="176" cy="200" r="8" fill={EQUIP_DARK} stroke={INK} strokeWidth="2" />
            </g>

            {/* RIGHT: Legs extended / curled peak */}
            <g transform="translate(340, 15)">
              <ellipse cx="140" cy="222" rx="100" ry="14" fill={SHADOW} />
              <rect x="75" y="148" width="90" height="14" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <rect x="65" y="88" width="16" height="72" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <path d="M95 162 L95 218 M150 162 L150 218" stroke={INK} strokeWidth="4" />
              <circle cx="98" cy="68" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M86 62 Q98 50 110 62 Z" fill={INK} />
              <path
                d={archetype === 'leg_extension' ? 'M94 86 L98 148 L164 148 L224 148' : 'M94 86 L98 148 L164 148 L128 202'}
                fill="none"
                stroke={INK}
                strokeWidth="15"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={archetype === 'leg_extension' ? 'M94 86 L98 148 L164 148 L224 148' : 'M94 86 L98 148 L164 148 L128 202'}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={archetype === 'leg_extension' ? 'M116 142 L162 142' : 'M116 153 L162 153'}
                stroke={ACTIVE}
                strokeWidth="11"
                strokeLinecap="round"
              />
              <rect x="88" y="135" width="32" height="22" rx="6" fill={INK} />
              <circle cx={archetype === 'leg_extension' ? 216 : 122} cy={archetype === 'leg_extension' ? 140 : 196} r="8" fill={EQUIP_DARK} stroke={INK} strokeWidth="2" />
            </g>
          </>
        );

      case 'calf_raise':
        return (
          <>
            {/* LEFT: Heels lowered stretch */}
            <g transform="translate(55, 10)">
              <ellipse cx="115" cy="232" rx="68" ry="12" fill={SHADOW} />
              <rect x="75" y="216" width="80" height="14" rx="3" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <path d="M100 148 L96 222 M130 148 L134 222" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M100 148 L96 222 M130 148 L134 222" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              {/* Calves highlighted */}
              <path d="M98 182 L96 208 M132 182 L134 208" stroke={ACTIVE} strokeWidth="7" strokeLinecap="round" />
              <path d="M90 126 L140 126 L144 160 L86 160 Z" fill={INK} />
              <path d="M88 68 L142 68 L136 128 L94 128 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <circle cx="115" cy="46" r="14" fill={INK} />
            </g>

            {/* RIGHT: High on toes peak */}
            <g transform="translate(355, 10)">
              <ellipse cx="115" cy="232" rx="68" ry="12" fill={SHADOW} />
              <rect x="75" y="216" width="80" height="14" rx="3" fill={EQUIP} stroke={INK} strokeWidth="2.5" />
              <path d="M100 136 L96 212 M130 136 L134 212" stroke={INK} strokeWidth="11" strokeLinecap="round" />
              <path d="M100 136 L96 212 M130 136 L134 212" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              <path d="M98 168 L96 196 M132 168 L134 196" stroke={ACTIVE} strokeWidth="8.5" strokeLinecap="round" />
              <path d="M90 114 L140 114 L144 148 L86 148 Z" fill={INK} />
              <path d="M88 56 L142 56 L136 116 L94 116 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <circle cx="115" cy="34" r="14" fill={INK} />
            </g>
          </>
        );

      default:
        // Core Plank / Crunch / General Core Brace
        return (
          <>
            {/* LEFT: Forearm Plank */}
            <g transform="translate(20, 22)">
              <ellipse cx="145" cy="210" rx="115" ry="14" fill={SHADOW} />
              <rect x="42" y="198" width="206" height="8" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2" />
              <path d="M62 192 L138 166 L204 156" stroke={INK} strokeWidth="14" strokeLinecap="round" fill="none" />
              <path d="M62 192 L138 166 L204 156" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" fill="none" />
              {/* Abs highlighted */}
              <path d="M142 168 L186 160" stroke={ACTIVE} strokeWidth="10" strokeLinecap="round" />
              <path d="M114 174 L146 164" stroke={INK} strokeWidth="15" strokeLinecap="round" />
              <circle cx="222" cy="152" r="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M214 142 Q226 138 232 149 Z" fill={INK} />
              <path d="M200 160 L198 194 L222 194" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M200 160 L198 194 L222 194" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </g>

            {/* RIGHT: Active Core Crunch / Leg Raise */}
            <g transform="translate(330, 22)">
              <ellipse cx="145" cy="210" rx="115" ry="14" fill={SHADOW} />
              <rect x="42" y="198" width="206" height="8" rx="4" fill={EQUIP} stroke={INK} strokeWidth="2" />
              {/* Supine braced crunch */}
              <path d="M90 156 L132 186 L180 144 L214 154" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M90 156 L132 186 L180 144 L214 154" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M104 166 L138 184" stroke={ACTIVE} strokeWidth="11" strokeLinecap="round" />
              <circle cx="140" cy="184" r="12" fill={INK} />
              <circle cx="78" cy="144" r="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
              <path d="M68 139 Q78 128 89 139 Z" fill={INK} />
            </g>
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 640 260"
      className="h-auto w-full bg-white"
      role="img"
      aria-label={`Two-stage anatomical execution diagram highlighting ${primaryMuscle}`}
    >
      <rect width="640" height="260" fill="#FFFFFF" />
      <line x1="320" y1="24" x2="320" y2="236" stroke="#E3F2FD" strokeWidth="2" strokeDasharray="6 6" />
      {renderScene()}
    </svg>
  );
}
