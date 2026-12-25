/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, mul, vec2, floor, float, mod, fract, vec3, Loop, int, dot, If, sqrt, add, smoothstep, step } from 'three/tsl';
import { uZi, uZm } from '../dane.js';
import { h2 } from './szum.js';


/* temperatura na wysokosci z: teraz i srednia z doby */

export const tZ = /*@__PURE__*/ Fn( ( [ z ] ) => {

	return uZi.x.sub( mul( .0065, z.sub( 780. ) ) );

}, { z: 'float', return: 'float' } );

export const tM = /*@__PURE__*/ Fn( ( [ z ] ) => {

	return uZm.x.sub( mul( .0065, z.sub( 780. ) ) );

}, { z: 'float', return: 'float' } );

/* komorki: odleglosc do srodka i los */

export const kom = /*@__PURE__*/ Fn( ( [ q, j ] ) => {

	const c = vec2( floor( q ) ).toVar();
	const h = float( h2( mod( c, 811. ).add( 3. ) ) ).toVar(), k = float( h2( mod( c, 811. ).mul( 1.7 ).add( 91. ) ) ).toVar();
	const e = vec2( fract( q ).sub( .5 ).sub( vec2( fract( h.mul( 53.7 ) ), fract( k.mul( 91.3 ) ) ).sub( .5 ).mul( j ) ) ).toVar();

	return vec3( e, h );

}, { q: 'vec2', j: 'float', return: 'vec3' } );

/* kra: komorki Woronoja; x = 1 na tafli, y = brzeg */

export const kra = /*@__PURE__*/ Fn( ( [ q, cf ] ) => {

	const c = vec2( floor( q ) ).toVar(), f = vec2( fract( q ) ).toVar();
	const a = float( 9. ).toVar(), b = float( 9. ).toVar(), id = float( 0. ).toVar();

	Loop( { start: int( - 1 ), end: 1, name: 'j', condition: '<=' }, ( { j } ) => {

		Loop( { start: int( - 1 ), end: 1, condition: '<=' }, ( { i } ) => {

			const g = vec2( float( i ), float( j ) ).toVar();
			const k = vec2( mod( c.add( g ), 997. ) ).toVar();
			const h = float( h2( k.add( 5. ) ) ).toVar();
			const o = vec2( g.add( .5 ).add( mul( .72, vec2( h, h2( k.mul( 1.3 ).add( 41. ) ) ).sub( .5 ) ) ).sub( f ) ).toVar();
			const d = float( dot( o, o ) ).toVar();

			If( d.lessThan( a ), () => {

				b.assign( a );
				a.assign( d );
				id.assign( fract( h.mul( 37.7 ) ) );

			} ).ElseIf( d.lessThan( b ), () => {

				b.assign( d );

			} );

		} );

	} );

	const e = float( sqrt( b ).sub( sqrt( a ) ) ).toVar();
	const w = float( add( .10, mul( .16, fract( id.mul( 7.3 ) ) ) ) ).toVar();

	return vec2( smoothstep( w, w.add( .05 ), e ).mul( step( id, cf ) ), smoothstep( w.add( .20 ), w.add( .03 ), e ) );

}, { q: 'vec2', cf: 'float', return: 'vec2' } );
