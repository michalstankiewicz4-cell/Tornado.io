/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, vec4, vec3, If, dot, float, add, mul, pow, sin, smoothstep, min, exp } from 'three/tsl';
import { uNb, uGw, uMd, uVP, uTm, uRes } from '../dane.js';


export const Sg = struct( {
	kl: 'vec4',
	Q: 'vec2',
	C: 'vec3'
}, 'Sg' );

export const gwV = /*@__PURE__*/ Fn( ( [ q, a, b ] ) => {

	const r_ = Sg().toVar();
	r_.get( 'kl' ).assign( vec4( 2., 2., 2., 1. ) );
	r_.get( 'Q' ).assign( q );
	r_.get( 'C' ).assign( vec3( 0. ) );

	If( uNb.lessThanEqual( .01 ), () => {

		return r_;

	} );

	const d = vec3( a.xyz.mul( uGw ) ).toVar();

	If( d.z.lessThan( - .12 ).or( dot( d, uMd ).greaterThan( .99997 ) ), () => {

		return r_;

	} );

	const g = vec4( uVP.mul( vec4( d.mul( 1000. ), 1. ) ) ).toVar();

	If( g.w.lessThanEqual( 0. ), () => {

		return r_;

	} );

	const f = float( a.w ).toVar();
	const px = float( add( 1.15, mul( 1.25, pow( f, .32 ) ) ) ).toVar();
	const mg = float( add( 1., mul( .38, sin( uTm.mul( add( 5., mul( 9., b.w ) ) ).add( b.w.mul( 90. ) ) ) ).mul( sin( uTm.mul( 3.3 ).add( b.w.mul( 41. ) ) ) ).mul( smoothstep( .75, .05, d.z ) ) ) ).toVar();
	r_.get( 'kl' ).assign( vec4( g.xy.add( q.mul( px ).div( uRes ).mul( 2. ).mul( g.w ) ), g.w.mul( 1e-9 ), g.w ) );
	r_.get( 'C' ).assign( b.rgb.mul( pow( f, .86 ) ).mul( uNb ).mul( mg ).mul( .62 ).div( px.mul( px ) ).mul( min( uRes.y.div( 700. ).add( .45 ), 2.2 ) ) );

	return r_;

}, { q: 'vec2', a: 'vec4', b: 'vec4', return: 'Sg' } );

export const gwF = /*@__PURE__*/ Fn( ( [ Q, C ] ) => {

	const x = float( dot( Q, Q ) ).toVar();

	If( x.greaterThan( 1. ), () => {

		return vec4( 0. );

	} );

	return vec4( C.mul( exp( x.negate().mul( 3.4 ) ) ).mul( 2.2 ), 0. );

}, { Q: 'vec2', C: 'vec3', return: 'vec4' } );
