/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec2, float, dot, vec4, max, log2, fract, mul, select, smoothstep, sub, If, vec3, length } from 'three/tsl';
import { uFr, uD_l, uN_l, hH, uMz, uZs } from '../dane.js';
import { inn, nrmOf, iu, hgt, skR } from './teren.js';
import { rvB, rvH } from './rzeki.js';
import { osM, osH } from './osobliwosci.js';
import { usQ, usI, usH, usB } from './rzezba.js';
import { rzH } from './rozpad.js';
import { zbH } from './masy.js';


/* fale śniegu: łagodny stok od strony wiatru, stromy po zawietrznej; do ok. 0,8 m wysokości co kilkanaście metrów, płatami */

export const zaR = /*@__PURE__*/ Fn( ( [ p, e ] ) => {

	const W = vec2( uFr.xy ).toVar();
	const s = float( dot( p, W ) ).toVar(), c = float( p.y.mul( W.x ).sub( p.x.mul( W.y ) ) ).toVar();
	const A = vec4( uD_l( vec2( c.div( 230. ), s.div( 900. ) ), 6., max( log2( e.mul( 2.2 ) ), 2. ) ) ).toVar(), B = vec4( uD_l( vec2( s.div( 520. ).add( .3 ), c.div( 260. ) ), 6., max( log2( e.mul( 2. ) ), 2.5 ) ) ).toVar(), C = vec4( uD_l( vec2( s.div( 33. ), c.div( 6.7 ) ), 6., max( log2( e.mul( 76. ) ), 0. ) ) ).toVar();
	const t = float( fract( s.div( 17. ).add( mul( 3.4, A.g ) ) ) ).toVar();
	const f = float( select( t.lessThan( .74 ), smoothstep( 0., .74, t ), sub( 1., smoothstep( .74, 1., t ) ) ) ).toVar();

	return mul( .85, f ).mul( smoothstep( .40, .60, B.g.mul( .8 ).add( A.g.mul( .2 ) ) ) ).add( mul( .05, C.g ) );

}, { p: 'vec2', e: 'float', return: 'float' } );

/* gdzie śnieg się odkłada: x: ile zostaje z fal (mniej na stoku nawietrznym i stromym), y: odkład za przełamaniem terenu i w zagłębieniu [m] */

export const zaL = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( inn( p ).lessThan( .5 ), () => {

		return vec2( 0. );

	} );

	const n = vec3( nrmOf( uN_l( iu( p ), 1. ) ) ).toVar();
	const g = vec2( n.xy.negate().div( max( n.z, .05 ) ) ).toVar();
	const sl = float( length( g ) ).toVar(), gw = float( dot( g, uFr.xy ) ).toVar();
	const st = float( sub( 1., smoothstep( .62, .95, sl ) ) ).toVar();
	const zh = float( hH( iu( p ), 2. ) ).toVar();
	const k = float( hH( iu( p.add( vec2( 38., 0. ) ) ), 2. ).add( hH( iu( p.sub( vec2( 38., 0. ) ) ), 2. ) ).add( hH( iu( p.add( vec2( 0., 38. ) ) ), 2. ) ).add( hH( iu( p.sub( vec2( 0., 38. ) ) ), 2. ) ).mul( .25 ).sub( zh ) ).toVar();
	const wn = float( sub( 1., mul( .85, smoothstep( .04, .28, gw ) ) ) ).toVar();
	const rb = vec4( rvB( p ) ).toVar();
	const w = float( st.mul( sub( 1., osM( p ) ) ).mul( smoothstep( 1.2, 2.6, rb.x ) ).mul( smoothstep( uMz.y.add( 2. ), uMz.y.add( 6. ), zh ) ) ).toVar();

	return vec2( w.mul( wn ), w.mul( mul( 1.0, smoothstep( .03, .34, gw.negate() ) ).add( mul( .9, smoothstep( .15, 2.2, k ) ) ) ) );

}, { p: 'vec2', return: 'vec2' } );

/* grubość zaspy [m] */

export const zaG = /*@__PURE__*/ Fn( ( [ q, f ] ) => {

	return max( uZs.x.mul( q.x.mul( f ).add( q.y.mul( smoothstep( .0, .8, uZs.x.add( .2 ) ) ) ) ).sub( uZs.y ), 0. );

}, { q: 'vec2', f: 'float', return: 'float' } );

export const zaH = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return zaG( zaL( p ), zaR( p, .5 ) );

}, { p: 'vec2', return: 'float' } );

/* wysokość gruntu tak dokładna jak najdrobniejsza siatka terenu; pyta o nią kamera (src/grunt.js) */

export const grZ = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const z = float( hgt( p, - 3. ) ).toVar();
	z.addAssign( skR( p, - 3. ) );

	If( osM( p ).greaterThan( 0. ), () => {

		z.assign( osH( p, z ) );

	} );

	const uq = vec4( usQ( p ) ).toVar();

	If( usI( uq ), () => {

		z.assign( usH( p, uq, usB( p, uq ) ) );

	} );

	z.addAssign( rzH( p ) );
	z.assign( rvH( p, z ) );
	z.assign( zbH( p, z ) );

	If( uZs.x.greaterThan( 0. ), () => {

		z.addAssign( zaH( p ) );

	} );

	return z;

}, { p: 'vec2', return: 'float' } );
