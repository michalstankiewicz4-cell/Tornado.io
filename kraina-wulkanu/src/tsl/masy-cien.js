/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, If, vec2, any, lessThan, greaterThan, float, step, mix, Loop, add, mul, vec3, all, vec4, sub, exp, smoothstep, min, max } from 'three/tsl';
import { uRc, uKs, uRw, uRs_l, uTm } from '../dane.js';
import { H } from './kafelki.js';
import { hgt } from './teren.js';
import { vn } from './szum.js';


/* cien obloku na ziemi: gestosc bez tekstury szumu (teren ma juz komplet 16 tekstur) */

export const zbS = /*@__PURE__*/ Fn( ( [ P_ ] ) => {

	If( uRc.x.lessThan( - .5 ).or( uKs.z.lessThan( .03 ) ), () => {

		return 1.;

	} );

	const u = vec2( P_.xy.sub( uRw.xy ).div( uRw.z ).add( .5 ) ).toVar();

	If( any( lessThan( u, vec2( - .2 ) ) ).or( any( greaterThan( u, vec2( 1.2 ) ) ) ), () => {

		return 1.;

	} );

	const kp = float( step( uRc.x, .5 ) ).toVar(), o = float( 0. ).toVar();
	const L_ = float( mix( 38., 300., kp ) ).toVar();

	Loop( 4, ( { i } ) => {

		const l = float( L_.mul( add( .12, mul( .42, float( i ) ) ) ) ).toVar();
		const p = vec3( P_.add( uKs.mul( l ) ) ).toVar();
		const w = vec2( p.xy.sub( uRw.xy ).div( uRw.z ).add( .5 ) ).toVar();

		If( all( greaterThan( w, vec2( .012 ) ) ).and( all( lessThan( w, vec2( .988 ) ) ) ), () => {

			const s = vec4( uRs_l( vec3( w, uRc.x ), 0. ) ).toVar();
			const a = float( uRw.w.sub( s.x ) ).toVar();

			If( s.w.greaterThan( .8 ).and( a.greaterThan( 0. ) ), () => {

				const H = float( s.w.mul( mix( sub( 1., exp( a.negate().div( 4.5 ) ) ).mul( mix( 1., .62, smoothstep( 12., 60., a ) ) ), add( .20, mul( .80, sub( 1., exp( a.negate().div( 16. ) ) ) ) ).mul( add( 1., mul( .013, min( a, 110. ) ) ) ), kp ) ).add( .5 ) ).toVar();
				const zn = float( mix( exp( max( a.sub( 9. ), 0. ).negate().div( 26. ) ), exp( max( a.sub( 32. ), 0. ).negate().div( 85. ) ), kp ).mul( uRc.y ) ).toVar();
				o.addAssign( smoothstep( 1.05, .45, p.z.sub( hgt( p.xy, 1. ) ).div( H ).add( mul( .5, vn( p.xy.div( L_.mul( .45 ) ).add( uTm.mul( .05 ) ) ).sub( .5 ) ) ) ).mul( zn ).mul( L_ ).mul( .40 ) );

			} );

		} );

	} );

	return mix( 1., exp( o.negate().mul( mix( .045, .010, kp ) ) ), .92 );

}, { P_: 'vec3', return: 'float' } );
