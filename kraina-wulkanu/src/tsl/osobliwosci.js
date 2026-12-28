/* TSL: przeniesione z wersji WebGL 2 */
import { vec2, Fn, float, smoothstep, length, max, mul, vec3, If, add, sub, step, pow, clamp, mix, dot, sqrt, normalize, min, cos, sin, floor, fract, abs, vec4 } from 'three/tsl';
import { uMk, uTm, uKs, uD_s } from '../dane.js';
import { gtM, gtH } from './geotermia.js';
import { vn } from './szum.js';
import { hgt } from './teren.js';
import { bb } from './swiatlo.js';


export const oGZ = vec2( 3288., - 13128. );
export const oRO = vec2( 8688., - 6600. );
export const oBL = vec2( 1728., - 4272. );
export const oLW = vec2( 3600., 8112. );
export const oJ0 = vec2( - 15648., 288. );
export const oJ1 = vec2( - 8856., - 5520. );

export const osM = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const m = float( smoothstep( 170., 80., length( p.sub( oGZ ) ) ) ).toVar();
	m.assign( max( m, smoothstep( 220., 130., length( p.sub( oRO ) ) ) ) );
	m.assign( max( m, smoothstep( 230., 150., length( p.sub( oBL ) ) ) ) );
	m.assign( max( m, smoothstep( 230., 152., length( p.sub( vec2( 7002., - 8994. ) ) ) ) ) );
	m.assign( max( m, smoothstep( 290., 190., length( p.sub( oLW ).sub( vec2( 40., 20. ) ) ) ) ) );
	m.assign( max( m, smoothstep( 90., 45., length( p.sub( oJ0 ) ) ) ) );
	m.assign( max( m, gtM( p ) ) );

	return max( m, smoothstep( 100., 55., length( p.sub( oJ1 ) ) ) );

}, { p: 'vec2', return: 'float' } );

/* najblizsze jeziorko: promien z nierownym brzegiem, promien, poziom */

export const lwJ = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.sub( oLW ) ).toVar();
	const w = float( mul( 7., vn( d.mul( .055 ) ).sub( .5 ) ).add( mul( 3.4, vn( d.mul( .19 ).add( 9. ) ).sub( .5 ) ) ).add( mul( 1.3, vn( d.mul( .6 ).add( 3. ) ).sub( .5 ) ) ) ).toVar();
	const o = vec3( 1e3, 1., 0. ).toVar();
	const a = float( 0. ).toVar();
	a.assign( length( d.sub( vec2( 0., 0. ) ) ).add( w ) );

	If( a.sub( 58. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 58., 1219.6 ) );

	} );

	a.assign( length( d.sub( vec2( 116., - 44. ) ) ).add( w ) );

	If( a.sub( 34. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 34., 1237.8 ) );

	} );

	a.assign( length( d.sub( vec2( 34., 112. ) ) ).add( w ) );

	If( a.sub( 24. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 24., 1232.6 ) );

	} );

	return o;

}, { p: 'vec2', return: 'vec3' } );

export const roJ = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.sub( oRO ) ).toVar();
	const w = float( add( 1., mul( .55, vn( d.mul( .045 ) ).sub( .5 ) ) ).add( mul( .34, vn( d.mul( .13 ).add( 5. ) ).sub( .5 ) ) ).add( mul( .10, vn( d.mul( .5 ).add( 2. ) ).sub( .5 ) ) ) ).toVar();
	const o = vec3( 1e3, 1., 0. ).toVar();
	const a = float( 0. ).toVar();
	a.assign( length( d.sub( vec2( 0., 0. ) ) ).mul( w ) );

	If( a.sub( 40. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 40., 774.11 ) );

	} );

	a.assign( length( d.sub( vec2( 74., 30. ) ) ).mul( w ) );

	If( a.sub( 19. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 19., 774.36 ) );

	} );

	a.assign( length( d.sub( vec2( - 58., 46. ) ) ).mul( w ) );

	If( a.sub( 13. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 13., 773.83 ) );

	} );

	a.assign( length( d.sub( vec2( 38., - 66. ) ) ).mul( w ) );

	If( a.sub( 9. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 9., 774.43 ) );

	} );

	a.assign( length( d.sub( vec2( - 52., - 40. ) ) ).mul( w ) );

	If( a.sub( 6. ).lessThan( o.x.sub( o.y ) ), () => {

		o.assign( vec3( a, 6., 773.96 ) );

	} );

	return o;

}, { p: 'vec2', return: 'vec3' } );

export const oBG = vec2( 7002., - 8994. );
export const oBZ = float( 772.24 );

export const bgD = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const a = vec2( p.sub( oBG ) ).toVar();
	const d = vec2( a.x.mul( .82 ).sub( a.y.mul( .57 ) ), a.x.mul( .57 ).add( a.y.mul( .82 ) ) ).toVar();

	return d.add( mul( 12., vec2( vn( d.mul( .047 ).add( 1. ) ), vn( d.mul( .047 ).add( 31. ) ) ).sub( .5 ) ) );

}, { p: 'vec2', return: 'vec2' } );

export const bgR = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( bgD( p ) ).toVar();
	const w = float( smoothstep( 150., 88., length( p.sub( oBG ) ).add( mul( 34., vn( d.mul( .021 ).add( 6. ) ).sub( .5 ) ) ) ) ).toVar();
	const g = float( mul( 1.75, vn( d.mul( .0165 ).add( 13. ) ).sub( .60 ) ).add( mul( .62, vn( d.mul( .052 ).add( 3. ) ).sub( .5 ) ) ).add( mul( .20, vn( d.mul( .21 ) ).sub( .5 ) ) ).add( mul( .06, vn( d.mul( 1.1 ) ).sub( .5 ) ) ) ).toVar();

	return vec2( g.add( mul( .75, sub( 1., w ) ) ), w );

}, { p: 'vec2', return: 'vec2' } );

/* pokrycie roślinami wysokimi: x trzcina, y pałka, z turzyca; dp głębokość wody [m], ujemna na lądzie */

export const bgZ = /*@__PURE__*/ Fn( ( [ p, dp ] ) => {

	const d = vec2( bgD( p ) ).toVar();
	const a = float( vn( d.mul( .026 ).add( 21. ) ) ).toVar(), b = float( vn( d.mul( .075 ).add( 40. ) ) ).toVar();
	const g = float( smoothstep( .20, .34, b ) ).toVar();

	return vec3( step( .43, a ).mul( step( a, .62 ) ).mul( smoothstep( - .55, - .30, dp ) ).mul( smoothstep( .62, .42, dp ) ), step( .62, a ).mul( smoothstep( - .10, .02, dp ) ).mul( smoothstep( .72, .52, dp ) ), max( step( a, .43 ).mul( smoothstep( - .42, - .20, dp ) ).mul( smoothstep( .46, .30, dp ) ).mul( g ), mul( .30, smoothstep( - .85, - .55, dp ) ).mul( smoothstep( - .24, - .44, dp ) ).mul( smoothstep( .42, .62, vn( d.mul( .09 ).add( 9. ) ) ) ) ) ).mul( vec3( g, g, 1. ) );

}, { p: 'vec2', dp: 'float', return: 'vec3' } );

/* bloto: rzezba w metrach wzgledem gruntu i udzial zaglebienia */

export const blR = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.sub( oBL ) ).toVar();
	const w = float( smoothstep( 150., 85., length( d ).add( mul( 34., vn( d.mul( .022 ).add( 3. ) ).sub( .5 ) ) ) ) ).toVar();
	const g = float( mul( .95, vn( d.mul( .030 ).add( 7. ) ).sub( .47 ) ).add( mul( .42, vn( d.mul( .105 ).add( 2. ) ).sub( .5 ) ) ).add( mul( .15, vn( d.mul( .37 ) ).sub( .5 ) ) ).add( mul( .045, vn( d.mul( 1.3 ) ).sub( .5 ) ) ) ).toVar();

	return vec2( g, w );

}, { p: 'vec2', return: 'vec2' } );

export const blW = /*@__PURE__*/ Fn( () => {

	return float( - .10 ).add( mul( .11, uMk ) );

}, { return: 'float' } );

export const gzP = /*@__PURE__*/ Fn( ( [ r_, d ] ) => {

	const z = float( float( - 29. ).add( mul( 15., pow( clamp( r_.sub( 9. ).div( 22. ), 0., 1. ), 1.25 ) ) ) ).toVar();
	z.assign( mix( z, 0., smoothstep( 30.4, 34.6, r_ ) ) );

	return z.sub( mul( .7, smoothstep( 39., 34.6, r_ ) ).mul( smoothstep( 33., 34.6, r_ ) ) ).add( vn( d.mul( .33 ).add( 4. ) ).sub( .5 ).mul( 1.7 ).mul( smoothstep( 33., 29., r_ ) ) ).add( vn( d.mul( 1.1 ) ).sub( .5 ).mul( .7 ).mul( smoothstep( 33., 29., r_ ) ) );

}, { r_: 'float', d: 'vec2', return: 'float' } );

export const gzR = /*@__PURE__*/ Fn( ( [ d ] ) => {

	return length( d ).add( mul( 3.2, vn( d.mul( .10 ).add( 1. ) ).sub( .5 ) ) ).add( mul( 1.7, vn( d.mul( .38 ).add( 8. ) ).sub( .5 ) ) ).add( mul( .5, vn( d.mul( 1.4 ) ).sub( .5 ) ) );

}, { d: 'vec2', return: 'float' } );

export const osH = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	const h = float( z ).toVar();
	const d = vec2( p.sub( oGZ ) ).toVar();

	If( dot( d, d ).lessThan( 2500. ), () => {

		h.assign( z.add( gzP( gzR( d ), d ) ) );

	} );

	d.assign( p.sub( oLW ) );

	If( dot( d, d ).lessThan( 40000. ), () => {

		const j = vec3( lwJ( p ) ).toVar();
		const e = float( j.x.sub( j.y ) ).toVar();
		const t = float( smoothstep( 7., .0, e ) ).toVar();
		h.assign( mix( z.add( mul( 1.5, smoothstep( 26., 7., e ) ).mul( smoothstep( 2., 7., e ) ) ), j.z.add( mul( .6, smoothstep( - 1.5, 1., e ) ) ), t ) );

		If( e.greaterThan( 0. ).and( e.lessThan( 9. ) ), () => {

			h.addAssign( vn( d.mul( .45 ) ).sub( .5 ).mul( 2.6 ).mul( smoothstep( 0., 2., e ) ).mul( smoothstep( 9., 5., e ) ) );

		} );

	} );

	d.assign( p.sub( oRO ) );

	If( dot( d, d ).lessThan( 26000. ), () => {

		const j = vec3( roJ( p ) ).toVar();
		const e = float( j.x.sub( j.y ) ).toVar();
		h.assign( mix( z, j.z.sub( 1.1 ), smoothstep( 7., - 5., e ) ) );
		h.addAssign( vn( d.mul( .7 ) ).sub( .5 ).mul( .35 ).mul( smoothstep( 12., 4., e ) ) );

	} );

	d.assign( p.sub( oBL ) );

	If( dot( d, d ).lessThan( 48400. ), () => {

		const b = vec2( blR( p ) ).toVar();

		If( b.y.greaterThan( 0. ), () => {

			h.assign( z.add( b.x.mul( b.y ) ) );

		} );

	} );

	d.assign( p.sub( oBG ) );

	If( dot( d, d ).lessThan( 48400. ), () => {

		const b = vec2( bgR( p ) ).toVar();

		If( b.y.greaterThan( 0. ), () => {

			h.assign( mix( mix( z, max( z, oBZ.add( .07 ) ), smoothstep( 0., .05, b.y ) ), oBZ.add( b.x ), b.y ) );

		} );

	} );

	h.assign( gtH( p, h ) );

	return h;

}, { p: 'vec2', z: 'float', return: 'float' } );

/* oswietlenie od ognia i lawy */

export const osG = /*@__PURE__*/ Fn( ( [ P_ ] ) => {

	const g = vec3( 0. ).toVar();
	const d = vec2( P_.xy.sub( oGZ ) ).toVar();
	const r2 = float( dot( d, d ) ).toVar();

	If( r2.lessThan( 4900. ), () => {

		const z = float( sub( 791.46, P_.z ) ).toVar();
		const fl = float( add( .82, mul( .22, vn( vec2( uTm.mul( 2.3 ), 1. ) ) ) ).add( mul( .16, vn( vec2( uTm.mul( 6.1 ), d.x.mul( .05 ).add( 4. ) ) ) ) ) ).toVar();
		g.addAssign( vec3( 1., .40, .125 ).mul( fl ).mul( mul( .34, smoothstep( - 1., 5., z ) ).mul( smoothstep( 46., 30., sqrt( r2 ) ) ).mul( mix( .35, 1., smoothstep( 2., 24., z ) ) ).add( mul( .006, smoothstep( 70., 34., sqrt( r2 ) ) ) ) ) );

	} );

	d.assign( P_.xy.sub( oLW ) );

	If( dot( d, d ).lessThan( 62500. ), () => {

		const j = vec3( lwJ( P_.xy ) ).toVar();
		const e = float( j.x.sub( j.y ) ).toVar();
		const z = float( P_.z.sub( j.z ) ).toVar();
		g.addAssign( vec3( 1., .24, .045 ).mul( mul( .42, smoothstep( 8.5, 1., e ) ).div( add( 1., z.mul( z ).mul( .012 ) ) ).add( mul( .006, smoothstep( 30., 6., e ) ) ) ) );

	} );

	return g;

}, { P_: 'vec3', return: 'vec3' } );

/* cien scian dolu na jego dnie: droga do krawedzi w strone Slonca */

export const osS = /*@__PURE__*/ Fn( ( [ P_ ] ) => {

	const s = float( 1. ).toVar();
	const k = vec2( normalize( uKs.xy.add( vec2( 1e-5, 0. ) ) ) ).toVar();
	const te = float( uKs.z.div( max( length( uKs.xy ), 1e-3 ) ) ).toVar();
	const d = vec2( P_.xy.sub( oGZ ) ).toVar();
	const b = float( 0. ).toVar(), c = float( 0. ).toVar();

	If( dot( d, d ).lessThan( 1300. ), () => {

		b.assign( dot( d, k ) );
		c.assign( sub( 33.5 * 33.5, dot( d, d ) ) );

		If( c.greaterThan( 0. ), () => {

			s.assign( smoothstep( - .6, .9, P_.z.add( b.negate().add( sqrt( b.mul( b ).add( c ) ) ).mul( te ) ).sub( 791.46 ) ) );

		} );

	} );

	d.assign( P_.xy.sub( oLW ).sub( vec2( 0., 0. ) ) );
	c.assign( sub( 3969., dot( d, d ) ) );

	If( c.greaterThan( 0. ), () => {

		b.assign( dot( d, k ) );
		const t = float( b.negate().add( sqrt( b.mul( b ).add( c ) ) ) ).toVar();
		s.assign( min( s, smoothstep( - 1., 1.6, P_.z.add( t.mul( te ) ).sub( hgt( P_.xy.add( k.mul( t.add( 2. ) ) ), 0. ) ) ) ) );

	} );

	d.assign( P_.xy.sub( oLW ).sub( vec2( 116., - 44. ) ) );
	c.assign( sub( 1521., dot( d, d ) ) );

	If( c.greaterThan( 0. ), () => {

		b.assign( dot( d, k ) );
		const t = float( b.negate().add( sqrt( b.mul( b ).add( c ) ) ) ).toVar();
		s.assign( min( s, smoothstep( - 1., 1.6, P_.z.add( t.mul( te ) ).sub( hgt( P_.xy.add( k.mul( t.add( 2. ) ) ), 0. ) ) ) ) );

	} );

	d.assign( P_.xy.sub( oLW ).sub( vec2( 34., 112. ) ) );
	c.assign( sub( 841., dot( d, d ) ) );

	If( c.greaterThan( 0. ), () => {

		b.assign( dot( d, k ) );
		const t = float( b.negate().add( sqrt( b.mul( b ).add( c ) ) ) ).toVar();
		s.assign( min( s, smoothstep( - 1., 1.6, P_.z.add( t.mul( te ) ).sub( hgt( P_.xy.add( k.mul( t.add( 2. ) ) ), 0. ) ) ) ) );

	} );

	return s;

}, { P_: 'vec3', return: 'float' } );

/* powierzchnia jeziorka lawy: ciemne plyty kozucha rozchodzace sie od miejsca wyplywu, jasne pekniecia, wrzacy brzeg */

export const lwF = /*@__PURE__*/ Fn( ( [ p, j, fp ] ) => {

	const d = vec2( p.sub( oLW ) ).toVar();
	const s0 = vec2( j.y.mul( .35 ).mul( vec2( cos( j.y ), sin( j.y ) ) ) ).toVar();
	const u = vec2( d.sub( floor( d.add( 20. ).div( 400. ) ).mul( 400. ) ) ).toVar();
	const t = float( uTm.mul( .011 ) ).toVar(), k0 = float( fract( t ) ).toVar(), k1 = float( fract( t.add( .5 ) ) ).toVar(), w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
	const v = vec2( vec2( .8, .6 ).mul( add( 26., mul( 6., sin( j.y ) ) ) ) ).toVar();
	const wr = vec2( mul( 3.2, vec2( vn( d.mul( .11 ).add( uTm.mul( .01 ) ) ).sub( .5 ), vn( d.mul( .11 ).add( 7. ) ).sub( .5 ) ) ) ).toVar();
	const a = vec2( u.sub( v.mul( k0 ) ).add( wr ) ).toVar(), b = vec2( u.sub( v.mul( k1 ) ).add( wr ).add( 33. ) ).toVar();
	const A = vec4( mix( uD_s( a.div( 64. ), 4. ), uD_s( b.div( 64. ), 4. ), w ) ).toVar(), B = vec4( mix( uD_s( a.div( 19. ), 4. ), uD_s( b.div( 19. ), 4. ), w ) ).toVar(), C = vec4( mix( uD_s( a.div( 7. ), 2. ), uD_s( b.div( 7. ), 2. ), w ) ).toVar();
	const pw = float( smoothstep( .40, .72, vn( d.mul( .032 ).add( uTm.mul( .013 ) ) ) ) ).toVar();
	const cr = float( max( smoothstep( .50, .92, A.b.add( mul( .25, C.b.sub( .5 ) ) ) ), mul( .62, smoothstep( .55, .95, B.b ) ).mul( smoothstep( .25, .9, pw ) ) ) ).toVar();
	const e = float( j.x.sub( j.y ) ).toVar();
	const br = float( smoothstep( - 5., - 1., e.add( mul( 2., C.b.sub( .5 ) ) ) ) ).toVar();
	const T = float( mix( add( .022, mul( .085, C.b ).mul( C.b ) ).add( mul( .075, pw ).mul( C.b ) ), 1.0, cr.mul( cr ).mul( add( .55, mul( .45, cr ) ) ).mul( mix( .62, 1., pw ) ) ) ).toVar();
	T.assign( max( T, add( .45, mul( .75, C.b ) ).mul( br ) ) );
	T.assign( mix( T, .34, smoothstep( 1., 14., fp ).mul( .7 ) ) );

	return bb( clamp( T, .03, 1.2 ) ).mul( 1.5 );

}, { p: 'vec2', j: 'vec3', fp: 'float', return: 'vec3' } );
