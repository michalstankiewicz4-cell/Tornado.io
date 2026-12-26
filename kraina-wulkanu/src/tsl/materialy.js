/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec2, dFdx, dFdy, float, floor, fract, sin, vec4, mix, smoothstep, mul, struct, sub, clamp, select, add, mod, max, vec3, If, dot, atan, Loop, cos, normalize, length, min, mat2, pow, abs, step, div, sqrt } from 'three/tsl';
import { uD_g, uBi_s, uD_s, uK_s, uPt, uSl, uBi_l, uK_l, uSn, uSw, uSg, uN_l } from '../dane.js';
import { vn, h2, fb } from './szum.js';
import { SZ, inn, WD, rzO, nrmOf, vq, dune, iu, zwi, gorA, zwQ, zwB, hgt } from './teren.js';
import { pgM } from './rzezba.js';
import { tM } from './slady.js';


export const txk = /*@__PURE__*/ Fn( ( [ u, l, o ] ) => {

	const dx = vec2( dFdx( u ) ).toVar(), dy = vec2( dFdy( u ) ).toVar();
	const k = float( vn( u.mul( .61 ).add( o ) ).mul( 9. ) ).toVar();
	const i = float( floor( k ) ).toVar(), f = float( k.sub( i ) ).toVar();
	const a = vec2( fract( sin( vec2( 3., 7. ).mul( i ).add( o ) ).mul( 17.31 ) ) ).toVar(), b = vec2( fract( sin( vec2( 3., 7. ).mul( i.add( 1. ) ).add( o ) ).mul( 17.31 ) ) ).toVar();
	const A = vec4( uD_g( u.add( a ), l, dx, dy ) ).toVar(), B = vec4( uD_g( u.add( b ), l, dx, dy ) ).toVar();

	return mix( A, B, smoothstep( .25, .75, f.sub( mul( .6, A.b.sub( B.b ) ) ) ) );

}, { u: 'vec2', l: 'float', o: 'float', return: 'vec4' } );

export const Bm = struct( {
	ice: 'float',
	mo: 'float',
	salt: 'float',
	ba: 'float',
	ca: 'float',
	lo: 'float',
	sa: 'float',
	ej: 'float',
	fl: 'vec4',
	rz: 'float',
	pl: 'float'
}, 'Bm' );

export const biom = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const b = Bm().toVar();
	const u = vec2( p.sub( vec2( 0., 49152. ) ).div( SZ ).add( .5 ) ).toVar();
	const i_ = float( inn( p ) ).toVar(), o_ = float( sub( 1., i_ ) ).toVar(), k = float( smoothstep( 24600., 25200., p.y ).mul( i_ ) ).toVar();
	const w0 = vec4( uBi_s( p.div( WD ).add( .5 ), 3. ) ).toVar(), w1 = vec4( uBi_s( p.div( WD ).add( .5 ), 4. ) ).toVar();
	const a = vec4( uBi_s( u, 0. ).mul( k ) ).toVar(), c = vec4( uBi_s( u, 1. ).mul( k ) ).toVar();
	b.get( 'ice' ).assign( a.r.add( w0.r.mul( o_ ) ) );
	b.get( 'mo' ).assign( a.g );
	b.get( 'salt' ).assign( a.b );
	b.get( 'ba' ).assign( a.a );
	b.get( 'ca' ).assign( c.r.add( w0.g.mul( o_ ) ) );
	b.get( 'rz' ).assign( rzO( p ).mul( o_ ) );
	b.get( 'pl' ).assign( c.a.add( w1.a.mul( o_ ) ) );
	b.get( 'lo' ).assign( c.g );
	b.get( 'sa' ).assign( clamp( c.b.mul( 2. ).sub( 1. ), 0., 1. ) );
	b.get( 'ej' ).assign( select( c.b.lessThan( .52 ), clamp( c.b.mul( 2.05 ), 0., 1. ), 0. ) );
	b.get( 'fl' ).assign( mix( vec4( w1.rg, .3, 0. ), uBi_s( u, 2. ), i_ ) );

	return b;

}, { p: 'vec2', return: 'Bm' } );

export const strata = /*@__PURE__*/ Fn( ( [ P, n1, n2, tone ] ) => {

	const top = float( add( 1238., P.x.sub( 18000. ).mul( .0022 ) ).sub( P.y.sub( 35000. ).mul( .0016 ) ).add( mul( 9., n1.sub( .5 ) ) ).add( mul( 2.5, n2.sub( .5 ) ) ) ).toVar();
	const t = float( mod( max( top.sub( P.z ), 0. ), 426. ) ).toVar();
	const soft = float( 0. ).toVar();
	const c = vec3( .275, .250, .190 ).toVar();

	If( t.lessThan( 62. ), () => {

		c.assign( vec3( .60, .475, .335 ) );

	} ).ElseIf( t.lessThan( 120. ), () => {

		c.assign( vec3( .43, .235, .150 ) );
		soft.assign( 1. );

	} ).ElseIf( t.lessThan( 146. ), () => {

		c.assign( vec3( .56, .37, .225 ) );

	} ).ElseIf( t.lessThan( 190. ), () => {

		c.assign( vec3( .34, .130, .072 ) );
		soft.assign( 1. );

	} ).ElseIf( t.lessThan( 210. ), () => {

		c.assign( vec3( .52, .265, .135 ) );

	} ).ElseIf( t.lessThan( 282. ), () => {

		c.assign( vec3( .315, .140, .088 ) );
		soft.assign( 1. );

	} ).ElseIf( t.lessThan( 336. ), () => {

		c.assign( vec3( .45, .190, .105 ) );

	} ).Else( () => {

		soft.assign( 1. );

	} );

	const lam = float( vn( vec2( P.z.mul( .23 ).add( n2.mul( 2. ) ), n1.mul( 3. ) ) ) ).toVar(), l2 = float( vn( vec2( P.z.mul( .9 ).add( 3. ), n2.mul( 4. ) ) ) ).toVar();
	c.mulAssign( add( .70, mul( .42, lam ) ).add( mul( .24, l2 ).mul( sub( 1., soft.mul( .4 ) ) ) ) );
	c.mulAssign( mix( 1., add( .60, mul( .75, tone ) ), .8 ) );

	return vec4( c, soft );

}, { P: 'vec3', n1: 'float', n2: 'float', tone: 'float', return: 'vec4' } );

export const clc = /*@__PURE__*/ Fn( ( [ k ] ) => {

	If( k.lessThan( 1. ), () => {

		return vec3( .42, .150, .085 );

	} );

	If( k.lessThan( 2. ), () => {

		return vec3( .60, .49, .36 );

	} );

	If( k.lessThan( 3. ), () => {

		return vec3( .335, .235, .245 );

	} );

	If( k.lessThan( 4. ), () => {

		return vec3( .53, .335, .135 );

	} );

	If( k.lessThan( 5. ), () => {

		return vec3( .37, .375, .305 );

	} );

	If( k.lessThan( 6. ), () => {

		return vec3( .64, .60, .53 );

	} );

	return vec3( .46, .205, .105 );

}, { k: 'float', return: 'vec3' } );

export const clay = /*@__PURE__*/ Fn( ( [ P, n1, n2 ] ) => {

	const t = float( P.z.div( 17. ).add( mul( 2.6, n1 ) ).add( mul( .9, n2 ) ).add( dot( P.xy, vec2( .00031, - .00022 ) ) ) ).toVar();
	const i = float( floor( t ) ).toVar(), f = float( t.sub( i ) ).toVar();
	const qa = vec3( clc( h2( vec2( i, 7. ) ).mul( 6.99 ) ) ).toVar(), qb = vec3( clc( h2( vec2( i.add( 1. ), 7. ) ).mul( 6.99 ) ) ).toVar();

	return mix( qa, qb, smoothstep( .72, 1., f ) ).mul( add( .86, mul( .24, vn( vec2( t.mul( 5. ), 1. ) ) ) ) );

}, { P: 'vec3', n1: 'float', n2: 'float', return: 'vec3' } );

export const cry = /*@__PURE__*/ Fn( ( [ p, d, s, o ] ) => {

	const a = float( atan( d.y, d.x ).div( .3926991 ) ).toVar();
	const i = float( floor( a ) ).toVar(), f = float( smoothstep( .3, .7, a.sub( i ) ) ).toVar();
	const r = vec4( 0. ).toVar();

	Loop( { start: 0, end: 2, name: 'k' }, ( { k } ) => {

		const g = float( i.add( float( k ) ).mul( .3926991 ) ).toVar();
		const e = vec2( cos( g ), sin( g ) ).toVar();
		const u = vec2( vec2( dot( p, e ), dot( p, vec2( e.y.negate(), e.x ) ) ).div( s ).add( o.mul( vec2( 3.7, 1.9 ) ).mul( mod( i.add( float( k ) ), 2. ).add( 1. ) ) ) ).toVar();
		const t = vec4( uD_s( u, 5. ) ).toVar();
		const n = vec2( t.rg.mul( 2. ).sub( 1. ) ).toVar();
		const nr = vec2( n.x.mul( e ).add( n.y.mul( vec2( e.y.negate(), e.x ) ) ) ).toVar();
		r.addAssign( vec4( nr, t.b, t.a ).mul( select( k.equal( 0 ), sub( 1., f ), f ) ) );

	} );

	return r;

}, { p: 'vec2', d: 'vec2', s: 'float', o: 'float', return: 'vec4' } );

/* wierzch: naga skała z łukami dawnych wydm, płaty czerwonego piasku */

export const plT = /*@__PURE__*/ Fn( ( [ p, fp, n1, n2, g1 ] ) => {

	const c = vec3( mix( vec3( .475, .275, .165 ), vec3( .560, .390, .265 ), smoothstep( .30, .68, n2 ) ) ).toVar();
	const w = float( dot( p, vec2( .86, .51 ) ).div( 27. ).add( mul( 4.2, fb( p.div( 140. ) ) ) ).add( mul( .9, fb( p.div( 21. ) ) ) ) ).toVar();
	const l = float( vn( vec2( w.mul( 2.1 ), 3. ) ) ).toVar();
	const nr = float( sub( 1., smoothstep( .6, 5., fp ) ) ).toVar();
	c.mulAssign( sub( 1., mul( .17, smoothstep( .52, .80, l ) ).mul( nr ) ) );
	c.assign( mix( c, vec3( .60, .475, .36 ), mul( .45, smoothstep( .56, .70, fb( p.div( 310. ).add( 4. ) ) ) ) ) );
	const sa = float( smoothstep( .47, .60, fb( p.div( 480. ).add( 17. ) ).mul( .75 ).add( mul( .25, n1 ) ).add( mul( .10, g1.b.sub( .5 ) ) ) ) ).toVar();
	c.assign( mix( c, mix( vec3( .500, .265, .140 ), vec3( .560, .330, .190 ), g1.a ), sa.mul( .85 ) ) );

	return c.mul( add( .84, mul( .32, g1.a ) ) );

}, { p: 'vec2', fp: 'float', n1: 'float', n2: 'float', g1: 'vec4', return: 'vec3' } );

/* ściany: głębokość pod dawną powierzchnią wybiera warstwę — pokrywa, pionowy klif z czarnymi zaciekami, ceglasty łupek z ławicami; nad nią jasny piaskowiec */

export const plS = /*@__PURE__*/ Fn( ( [ P, n, sl, n1, n2, tn, T ] ) => {

	const d = float( T.sub( P.z ).add( mul( 3., n2.sub( .5 ) ) ) ).toVar();
	const tg = vec2( normalize( vec2( n.y.negate(), n.x ).add( 1e-4 ) ) ).toVar();
	const u = float( dot( P.xy, vec2( .71, .70 ) ) ).toVar(), v = float( dot( P.xy, vec2( - .70, .71 ) ) ).toVar();
	const vr = float( vn( vec2( u.mul( .060 ).add( P.z.mul( .003 ) ), v.mul( .060 ) ) ) ).toVar(), v2 = float( vn( vec2( u.mul( .19 ), v.mul( .19 ).add( P.z.mul( .006 ) ) ) ) ).toVar();
	const la = float( vn( vec2( P.z.mul( .85 ).add( mul( 2., n2 ) ), n1.mul( 4. ) ) ) ).toVar(), lb = float( vn( vec2( P.z.mul( .24 ).add( n2.mul( 2. ) ), n1.mul( 3. ) ) ) ).toVar();
	const c = vec3( 0 ).toVar();

	If( d.lessThan( - 10. ), () => {

		c.assign( mix( vec3( .560, .350, .225 ), vec3( .640, .520, .390 ), smoothstep( - 25., - 120., d.add( mul( 30., n1.sub( .5 ) ) ) ) ) );
		c.mulAssign( add( .86, mul( .20, lb ) ).add( mul( .10, la ) ) );
		c.assign( mix( c, c.mul( vec3( .62, .52, .48 ) ), mul( .55, smoothstep( .56, .80, vr ) ).mul( smoothstep( .5, 1.1, sl ) ) ) );

	} ).ElseIf( d.lessThan( 17. ), () => {

		c.assign( vec3( .385, .285, .200 ).mul( add( .80, mul( .40, la ) ) ) );

	} ).ElseIf( d.lessThan( 143. ), () => {

		c.assign( mix( vec3( .440, .170, .080 ), vec3( .535, .255, .130 ), smoothstep( .25, .75, lb.mul( .6 ).add( mul( .4, n1 ) ) ) ) );
		c.mulAssign( add( .88, mul( .20, la ) ) );
		const st = float( smoothstep( .55, .78, vr.mul( .65 ).add( mul( .35, v2 ) ) ).mul( smoothstep( .7, 1.4, sl ) ) ).toVar();
		c.assign( mix( c, vec3( .125, .062, .046 ), st.mul( .68 ).mul( smoothstep( 150., 40., d ) ) ) );
		c.assign( mix( c, vec3( .60, .34, .20 ), mul( .35, smoothstep( .70, .90, v2 ) ).mul( smoothstep( .7, 1.4, sl ) ) ) );

	} ).Else( () => {

		const t = float( d.sub( 143. ).div( 23. ) ).toVar();
		const f = float( fract( t.add( mul( .35, n1.sub( .5 ) ) ) ) ).toVar(), b = float( h2( vec2( floor( t.add( mul( .35, n1.sub( .5 ) ) ) ), 11. ) ) ).toVar();
		c.assign( mix( vec3( .300, .098, .060 ), vec3( .405, .160, .092 ), b ) );
		c.assign( mix( c, vec3( .470, .255, .155 ), smoothstep( .80, .88, f ).mul( smoothstep( 1., .95, f ) ).mul( .8 ) ) );
		c.mulAssign( add( .84, mul( .30, la ) ) );
		c.assign( mix( c, vec3( .450, .215, .120 ), mul( .55, smoothstep( .40, .15, sl ) ) ) );

	} );

	return c.mul( mix( 1., add( .62, mul( .72, tn ) ), .75 ) );

}, { P: 'vec3', n: 'vec3', sl: 'float', n1: 'float', n2: 'float', tn: 'float', T: 'float', return: 'vec3' } );

export const Mt = struct( {
	a: 'vec3',
	n: 'vec3',
	snow: 'float',
	wet: 'float',
	a0: 'vec3',
	sx: 'float'
}, 'Mt' );

export const mat_ = /*@__PURE__*/ Fn( ( [ P, nm, fp ] ) => {

	const p = vec2( P.xy ).toVar();
	const z = float( P.z ).toVar();
	const n = vec3( nrmOf( nm ) ).toVar();
	const sl = float( length( n.xy ).div( n.z ) ).toVar(), cv = float( nm.b.sub( .5 ).mul( 2. ) ).toVar();
	const q = float( vq( p ) ).toVar();
	const du = float( dune( p ) ).toVar();
	const in_ = float( inn( p ) ).toVar();
	const os = vec4( mix( vec4( 1., 0., 0., .5 ), uK_s( iu( zwi( p ).xy ) ), min( 1., mul( 1.1, gorA( p, z, 0. ) ) ) ) ).toVar();
	os.assign( mix( os, uK_s( iu( p ) ), in_ ) );
	const sed = float( os.a ).toVar(), fl = float( os.g ).toVar();
	const n1 = float( fb( p.div( 900. ) ) ).toVar(), n2 = float( fb( p.div( 170. ).add( 9. ) ) ).toVar(), n3 = float( fb( p.div( 2600. ).add( 3. ) ) ).toVar();
	const f0 = float( sub( 1., smoothstep( .05, .22, fp ) ) ).toVar(), f1 = float( sub( 1., smoothstep( .8, 3.5, fp ) ) ).toVar(), f2 = float( sub( 1., smoothstep( 5., 20., fp ) ) ).toVar();
	const r0 = vec4( mix( vec4( .5 ), uD_s( p.div( 9. ), 0. ), f0 ) ).toVar(), r1 = vec4( mix( vec4( .5 ), txk( p.div( 43. ), 0., 1. ), f1 ) ).toVar(), r2 = vec4( mix( vec4( .5 ), txk( p.mul( mat2( .8, - .6, .6, .8 ) ).div( 210. ), 0., 2. ), f2 ) ).toVar(), g0 = vec4( mix( vec4( .5 ), uD_s( p.div( 5. ), 1. ), f0 ) ).toVar(), g1 = vec4( mix( vec4( .5 ), txk( p.mul( mat2( .6, - .8, .8, .6 ) ).div( 31. ), 1., 3. ), f1 ) ).toVar();
	const pg = float( pgM( p ) ).toVar();
	const rk = float( smoothstep( .22, .58, sl.add( mul( .18, n2.sub( .5 ) ) ) ).mul( sub( 1., mul( .96, pg ) ) ) ).toVar();
	const g3 = vec3( r0.rg.mul( 2. ).sub( 1. ).mul( .55 ).add( r1.rg.mul( 2. ).sub( 1. ).mul( .9 ) ).add( r2.rg.mul( 2. ).sub( 1. ).mul( mat2( .8, .6, - .6, .8 ) ).mul( 1.6 ) ), 0. ).toVar();

	If( rk.greaterThan( .02 ), () => {

		const w = vec3( pow( abs( n ), vec3( 3. ) ) ).toVar();
		w.divAssign( w.x.add( w.y ).add( w.z ) );
		const q3 = vec3( P ).toVar();
		const X = vec4( mix( vec4( .5 ), txk( q3.yz.div( 43. ), 0., 4. ), f1 ) ).toVar(), Y = vec4( mix( vec4( .5 ), txk( q3.xz.div( 43. ), 0., 5. ), f1 ) ).toVar(), X2 = vec4( mix( vec4( .5 ), txk( q3.yz.div( 210. ), 0., 6. ), f2 ) ).toVar(), Y2 = vec4( mix( vec4( .5 ), txk( q3.xz.div( 210. ), 0., 7. ), f2 ) ).toVar();
		const X0 = vec4( mix( vec4( .5 ), uD_s( q3.yz.div( 9. ), 0. ), f0 ) ).toVar(), Y0 = vec4( mix( vec4( .5 ), uD_s( q3.xz.div( 9. ), 0. ), f0 ) ).toVar();
		const a_ = vec2( X.rg.mul( 2. ).sub( 1. ).mul( 1.1 ).add( X2.rg.mul( 2. ).sub( 1. ).mul( 1.7 ) ).add( X0.rg.mul( 2. ).sub( 1. ).mul( .55 ) ) ).toVar(), b_ = vec2( Y.rg.mul( 2. ).sub( 1. ).mul( 1.1 ).add( Y2.rg.mul( 2. ).sub( 1. ).mul( 1.7 ) ).add( Y0.rg.mul( 2. ).sub( 1. ).mul( .55 ) ) ).toVar();
		g3.assign( g3.mul( w.z ).add( vec3( 0., a_ ).mul( w.x ) ).add( vec3( b_.x, 0., b_.y ).mul( w.y ) ) );
		r1.assign( r1.mul( w.z ).add( X.mul( w.x ) ).add( Y.mul( w.y ) ) );
		r2.assign( r2.mul( w.z ).add( X2.mul( w.x ) ).add( Y2.mul( w.y ) ) );
		r0.assign( r0.mul( w.z ).add( X0.mul( w.x ) ).add( Y0.mul( w.y ) ) );

	} );

	const dg = vec2( g0.rg.mul( 2. ).sub( 1. ).mul( .22 ).add( g1.rg.mul( 2. ).sub( 1. ).mul( add( .05, mul( .22, pg ) ) ) ).add( r1.rg.mul( 2. ).sub( 1. ).mul( .16 ).mul( pg ) ) ).toVar();
	const far = float( smoothstep( 3., 40., fp ) ).toVar();
	const west = float( smoothstep( 1500., - 3500., p.x.add( mul( 2500., n3.sub( .5 ) ) ) ) ).toVar();
	const tone = float( r1.a.mul( .5 ).add( r2.a.mul( .5 ) ) ).toVar();
	const gr = vec3( mix( vec3( .150, .140, .135 ), vec3( .335, .305, .275 ), smoothstep( .25, .75, tone.mul( .6 ).add( n2.mul( .55 ) ) ) ) ).toVar();
	gr.assign( mix( gr, vec3( .30, .225, .165 ), smoothstep( .50, .72, n1 ).mul( .65 ) ) );
	gr.mulAssign( mix( 1., .72, smoothstep( .62, .40, n3 ) ) );
	const t = float( z.div( 46. ).add( mul( 1.6, n1 ) ).add( mul( .5, n2 ) ).add( dot( p, vec2( .00022, .00012 ) ) ) ).toVar();
	const b = float( fract( t ) ).toVar(), bi = float( h2( vec2( floor( t ), 3. ) ) ).toVar();
	const sd = vec3( mix( vec3( .40, .215, .115 ), mix( vec3( .31, .135, .080 ), vec3( .52, .40, .27 ), step( .6, bi ) ), smoothstep( .15, .5, bi ) ) ).toVar();
	sd.assign( mix( sd, vec3( .24, .19, .175 ), smoothstep( .82, .95, bi ) ) );
	sd.mulAssign( add( .86, mul( .28, smoothstep( .0, .25, b ) ).mul( smoothstep( 1., .8, b ) ) ) );
	sd.assign( mix( sd, sd.mul( mix( .7, 1.25, tone ) ), .7 ) );
	const vol = float( sub( 1., smoothstep( 8.0, 11.5, q.add( mul( 4.6, n1.sub( .5 ) ) ).add( mul( 3.2, n3.sub( .5 ) ) ).add( mul( 1.4, n2.sub( .5 ) ) ).sub( mul( 2.6, smoothstep( .42, .62, fl ) ) ) ) ) ).toVar();
	const up = float( smoothstep( 4.2, .6, q ) ).toVar();
	const ba = vec3( mix( vec3( .060, .056, .055 ), vec3( .120, .110, .103 ), smoothstep( .35, .7, n2.mul( .6 ).add( tone.mul( .45 ) ) ) ) ).toVar();
	ba.assign( mix( ba, vec3( .175, .075, .048 ), smoothstep( .50, .68, n2.add( mul( .10, cv ) ) ).mul( .55 ).mul( smoothstep( 5.5, 1., q ) ) ) );
	ba.assign( mix( ba, vec3( .105, .100, .098 ).mul( add( .75, mul( .5, n2 ) ) ), mul( .65, smoothstep( .85, .45, sl ) ) ) );
	const rock = vec3( mix( sd, gr, west ) ).toVar();
	const pl = vec3( mix( vec3( .335, .265, .195 ), vec3( .235, .190, .150 ), smoothstep( .35, .7, n1 ) ) ).toVar();
	pl.assign( mix( pl, vec3( .42, .345, .26 ), smoothstep( .54, .75, n2 ).mul( .55 ) ) );
	pl.assign( mix( pl, vec3( .30, .20, .135 ), smoothstep( .48, .62, n3 ).mul( .5 ) ) );
	pl.assign( mix( pl, vec3( .185, .165, .15 ), smoothstep( .50, .36, n3.add( mul( .25, n2.sub( .5 ) ) ) ).mul( .55 ) ) );

	If( pg.greaterThan( 0. ), () => {

		const gz = float( smoothstep( .06, - .05, cv.add( mul( .06, n2.sub( .5 ) ) ) ) ).toVar();
		const hc = vec3( mix( vec3( .190, .145, .100 ), vec3( .345, .270, .180 ), gz ) ).toVar();
		hc.assign( mix( hc, vec3( .330, .205, .125 ), mul( .75, smoothstep( .50, .66, n1.add( mul( .25, r1.a.sub( .5 ) ) ) ) ) ) );
		hc.assign( mix( hc, vec3( .430, .380, .300 ), mul( .7, smoothstep( .56, .74, n2.mul( .5 ).add( r1.b.mul( .5 ) ) ) ).mul( gz ) ) );
		hc.mulAssign( add( .72, mul( .56, mix( .5, r1.a, f1 ) ) ) );
		pl.assign( mix( pl, hc, pg.mul( .9 ) ) );

	} );

	pl.mulAssign( add( .80, mul( .40, mix( g1.a, .5, mul( .6, far ) ) ) ) );
	const wa_ = float( abs( fb( p.div( 1500. ).add( mul( .25, vec2( n1, n2 ) ) ).add( 5. ) ).sub( .47 ) ) ).toVar(), wb_ = float( abs( fb( p.div( 520. ).add( 2. ) ).sub( .5 ) ) ).toVar();
	const ch = float( max( smoothstep( .50, .66, fl ), max( smoothstep( .022, .006, wa_ ), mul( .7, smoothstep( .020, .004, wb_ ) ).mul( smoothstep( .09, .03, wa_ ) ) ).mul( sub( 1., rk ) ) ) ).toVar();
	pl.assign( mix( pl, vec3( .20, .165, .135 ), mul( .5, smoothstep( .055, .028, wa_ ) ) ) );
	pl.assign( mix( pl, vec3( .45, .395, .32 ), ch.mul( .6 ) ) );
	const scr = vec3( mix( rock.mul( 1.12 ).add( .02 ), pl, add( .35, mul( .25, n2 ) ) ) ).toVar();
	const a = vec3( mix( pl, scr, smoothstep( .07, .24, sl ).mul( sub( 1., mul( .95, pg ) ) ) ) ).toVar();
	a.assign( mix( a, rock, rk ) );
	const d = vec2( dg.mul( sub( 1., rk ) ) ).toVar();
	a.assign( mix( a, scr.mul( 1.08 ), smoothstep( .55, .85, sed ).mul( sub( 1., rk.mul( .6 ) ) ).mul( sub( 1., mul( .95, pg ) ) ).mul( .7 ) ) );
	a.assign( mix( a, ba, vol ) );

	If( q.lessThan( .75 ), () => {

		const R = float( q.mul( 1e3 ) ).toVar();
		const cr = vec3( mix( vec3( .13, .085, .06 ), vec3( .36, .28, .10 ), smoothstep( .52, .7, n2.add( mul( .2, r1.a ) ) ).mul( .55 ) ) ).toVar();
		a.assign( mix( a, cr, smoothstep( 620., 330., R ).mul( .8 ) ) );
		a.assign( mix( a, vec3( .030 ), smoothstep( 190., 125., R ) ) );

	} );

	const bed = float( smoothstep( .60, .70, fl ).mul( step( .02, sl ) ).mul( sub( 1., vol ) ) ).toVar();
	a.assign( mix( a, vec3( .40, .385, .36 ).mul( add( .7, mul( .5, g0.a ) ) ), bed.mul( .7 ) ) );
	const wet = float( smoothstep( .735, .775, fl.add( uPt.sub( 1. ).mul( .10 ) ) ).mul( sub( 1., vol ) ).mul( smoothstep( - 1500., - 6500., p.x ) ) ).toVar();
	a.assign( mix( a, vec3( .045, .075, .080 ), wet.mul( .85 ) ) );

	If( true, () => {

		const wi_ = float( wet.mul( smoothstep( 1., - 4., tM( z ) ) ) ).toVar();
		a.assign( mix( a, mix( vec3( .40, .53, .61 ), vec3( .70, .77, .81 ), g1.a ), wi_.mul( .9 ) ) );
		wet.mulAssign( sub( 1., mul( .7, wi_ ) ) );

	} );

	If( du.greaterThan( .003 ), () => {

		const sm = float( smoothstep( .02, .25, du.add( mul( .10, n2.sub( .5 ) ) ) ) ).toVar();
		const sa = vec3( mix( vec3( .560, .335, .165 ), vec3( .640, .430, .245 ), smoothstep( .35, .7, n1 ) ) ).toVar();
		sa.assign( mix( sa, vec3( .80, .765, .70 ).mul( add( .95, mul( .08, n1 ) ) ), smoothstep( 30000., 36000., p.y ) ) );
		sa.mulAssign( add( .93, mul( .14, n2 ) ) );
		sa.assign( mix( sa, sa.mul( vec3( .82, .80, .78 ) ), smoothstep( .42, .62, sl ).mul( .45 ) ) );
		a.assign( mix( a, sa, sm ) );
		d.mulAssign( sub( 1., sm ) );
		g3.mulAssign( sub( 1., sm ) );
		rk.mulAssign( sub( 1., sm ) );
		const w = vec2( 0.93937, 0.34290 ).toVar();
		const wr = float( dot( p, w ).add( mul( 1.6, vn( p.mul( .21 ) ) ) ).add( mul( .35, vn( p.mul( .9 ) ) ) ) ).toVar();
		const k1 = float( smoothstep( 1.4, .25, fp ) ).toVar(), k2 = float( smoothstep( .09, .02, fp ) ).toVar(), av = float( smoothstep( .60, .42, sl ) ).toVar();
		d.addAssign( w.mul( sm ).mul( av ).mul( sub( 1., mul( .8, uSl.w ) ) ).mul( k1.mul( .10 ).mul( cos( wr.mul( .72 ).add( mul( 2., vn( p.mul( .06 ) ) ) ) ) ).add( k2.mul( .22 ).mul( cos( wr.mul( 17. ).add( mul( 3., vn( p.mul( 1.3 ) ) ) ) ) ) ) ) );

	} );

	const cold = float( 0. ).toVar(), wetI = float( 0. ).toVar();

	If( p.y.greaterThan( 13000. ).or( in_.lessThan( 1. ) ), () => {

		const B = biom( p ).toVar();
		const tn = float( r1.b.mul( .4 ).add( r2.b.mul( .6 ) ) ).toVar();
		cold.assign( smoothstep( 25000., 37000., p.y ).mul( smoothstep( 104000., 82000., p.y ) ).mul( smoothstep( - 3000., - 7500., p.x ) ) );

		If( true, () => {

			const e = float( sub( 1., smoothstep( .05, .16, sl ) ).mul( sub( 1., smoothstep( .02, .2, du ) ) ).mul( sub( 1., vol ) ).mul( sub( 1., mul( .8, pg ) ) ).mul( smoothstep( - 6800., - 3800., p.x.add( mul( 4200., n1.sub( .47 ) ) ) ) ).mul( smoothstep( - 2400., 2400., p.y.sub( 24600. ).add( mul( 15000., n3.sub( .47 ) ) ).add( mul( 5000., n1.sub( .47 ) ) ) ) ).mul( smoothstep( 9000., - 9000., p.y.sub( 88000. ).add( mul( 30000., n3.sub( .47 ) ) ) ) ).mul( smoothstep( 8000., - 8000., p.x.sub( 47000. ).add( mul( 34000., n3.sub( .47 ) ) ) ) ) ).toVar();
			const s1 = float( smoothstep( .50, .62, fb( p.div( 3100. ).add( 21. ) ) ) ).toVar(), s2 = float( smoothstep( .50, .60, fb( p.div( 2300. ).add( 47. ) ) ) ).toVar();
			const so = vec3( mix( vec3( .33, .235, .165 ), vec3( .385, .165, .085 ), s1 ) ).toVar();
			so.assign( mix( so, vec3( .130, .095, .070 ), s2.mul( .85 ) ) );
			so.mulAssign( add( .78, mul( .44, g1.a ) ) );
			const cl = float( smoothstep( .56, .66, fb( p.div( 1300. ).add( 3. ).add( mul( .2, n2 ) ) ) ) ).toVar();
			const k0 = vec4( mix( vec4( .5 ), uD_s( p.div( 11. ), 4. ), sub( 1., smoothstep( .03, .16, fp ) ) ) ).toVar(), k1 = vec4( mix( vec4( .5 ), uD_s( p.div( 67. ), 4. ), sub( 1., smoothstep( .2, 1., fp ) ) ) ).toVar();
			so.assign( mix( so, vec3( .40, .345, .275 ).mul( sub( 1., mul( .62, smoothstep( .45, .9, k0.b ) ) ).sub( mul( .25, smoothstep( .5, .9, k1.b ) ) ) ), cl ) );

			If( true, () => {

				const ub = vec2( p.sub( vec2( 0., 49152. ) ).div( SZ ).add( .5 ) ).toVar();
				const sa_ = float( smoothstep( 24600., 27000., p.y ).mul( in_ ) ).toVar();
				const al = float( uBi_l( ub, 1., 6. ).g.mul( sa_ ) ).toVar(), ac = float( uBi_l( ub, 0., 6. ).a.mul( sa_ ) ).toVar();
				const n_ = float( n2.mul( .55 ).add( n1.mul( .65 ) ).sub( .60 ) ).toVar();
				al.assign( smoothstep( .02, .42, al.add( n_.mul( .55 ) ) ).mul( step( .004, al ) ) );
				ac.assign( smoothstep( .02, .42, ac.add( n_.mul( .55 ) ) ).mul( step( .004, ac ) ) );
				so.assign( mix( so, vec3( .330, .250, .150 ).mul( add( .80, mul( .40, g1.a ) ) ), al.mul( .85 ) ) );
				so.assign( mix( so, vec3( .430, .355, .290 ).mul( add( .80, mul( .40, g1.a ) ) ), ac.mul( .85 ) ) );

			} );

			a.assign( mix( a, so, e.mul( .85 ).mul( sub( 1., ch.mul( .5 ) ) ) ) );
			d.assign( mix( d, k0.rg.mul( 2. ).sub( 1. ).negate().mul( .5 ), cl.mul( e ) ) );

		} );

		If( true, () => {

			const gy = float( mix( uBi_l( p.div( WD ).add( .5 ), 3., 2.2 ).b, uK_l( iu( p ), 4.5 ).b, in_ ) ).toVar();
			a.assign( mix( a, vec3( .60, .545, .455 ).mul( add( .85, mul( .3, g1.a ) ) ), smoothstep( .01, .12, gy ).mul( smoothstep( 30000., 36000., p.y ) ).mul( sub( 1., smoothstep( .02, .25, du ) ) ) ) );

		} );

		If( B.get( 'sa' ).greaterThan( .01 ), () => {

			const gv = vec3( mix( vec3( .235, .225, .215 ), vec3( .345, .33, .31 ), g1.a ) ).toVar();
			gv.mulAssign( add( .8, mul( .4, g0.a ) ) );
			a.assign( mix( a, gv, B.get( 'sa' ).mul( sub( 1., rk ) ) ) );

		} );

		If( B.get( 'ej' ).greaterThan( .01 ), () => {

			const ray = float( smoothstep( .42, .75, fb( vec2( atan( p.y.sub( 67200. ), p.x.sub( 15600. ) ).mul( 9. ), length( p.sub( vec2( 15600., 67200. ) ) ).div( 2600. ) ) ) ) ).toVar();
			const ec = vec3( mix( vec3( .40, .345, .285 ), vec3( .29, .245, .21 ), g1.a ) ).toVar();
			const R = float( length( p.sub( vec2( 15600., 67200. ) ) ) ).toVar();
			const in2 = float( smoothstep( 1000., 860., R ) ).toVar();
			const wl = vec3( mix( vec3( .43, .36, .29 ), vec3( .30, .215, .165 ), step( .5, fract( z.div( 31. ).add( n2 ) ) ) ).mul( add( .7, mul( .6, tn ) ) ) ).toVar();
			ec.assign( mix( ec, wl, in2.mul( smoothstep( .12, .35, sl ) ) ) );
			ec.assign( mix( ec, vec3( .47, .42, .35 ), in2.mul( sub( 1., smoothstep( .05, .16, sl ) ) ) ) );
			a.assign( mix( a, ec, max( B.get( 'ej' ).mul( mix( .35, .95, ray ) ), in2 ) ) );

		} );

		If( B.get( 'lo' ).greaterThan( .01 ), () => {

			const w = float( smoothstep( .20, .55, sl ) ).toVar();
			const pb = float( smoothstep( .42, .5, fract( z.div( 23. ).add( mul( 1.3, n1 ) ) ) ).mul( smoothstep( .62, .54, fract( z.div( 23. ).add( mul( 1.3, n1 ) ) ) ) ) ).toVar();
			const le = vec3( mix( vec3( .545, .405, .215 ), vec3( .62, .485, .285 ), n2 ).mul( add( .80, mul( .4, tn ) ) ) ).toVar();
			le.assign( mix( le, vec3( .33, .185, .10 ), pb.mul( .8 ) ) );
			const cz = vec3( mix( vec3( .085, .062, .045 ), vec3( .250, .188, .115 ), mul( .85, smoothstep( .44, .66, n1.mul( .5 ).add( n2.mul( .55 ) ) ) ) ).mul( add( .75, mul( .6, g1.a ) ) ) ).toVar();
			a.assign( mix( a, mix( cz, le, w ), B.get( 'lo' ) ) );
			g3.mulAssign( mix( 1., .45, B.get( 'lo' ) ) );

		} );

		If( B.get( 'ba' ).greaterThan( .01 ), () => {

			const c = vec3( clay( P, n1, n2 ).mul( add( .82, mul( .34, g1.a ) ) ) ).toVar();
			c.assign( mix( c, vec3( .52, .43, .34 ), sub( 1., smoothstep( .04, .16, sl ) ).mul( .6 ) ) );
			a.assign( mix( a, c, B.get( 'ba' ) ) );
			g3.mulAssign( mix( 1., .30, B.get( 'ba' ) ) );

		} );

		If( B.get( 'ca' ).greaterThan( .01 ), () => {

			const st4 = vec4( strata( P, n1, n2, tn ) ).toVar();
			const c = vec3( st4.rgb ).toVar();
			const so = float( st4.w ).toVar();
			const ck = float( smoothstep( .45, 1.05, sl ) ).toVar();
			const sd_ = vec2( normalize( vec2( n.y.negate(), n.x ).add( 1e-4 ) ) ).toVar();
			const vr = float( vn( vec2( dot( p, vec2( .71, .70 ) ).mul( .055 ).add( P.z.mul( .004 ) ), dot( p, vec2( - .7, .71 ) ).mul( .055 ) ) ) ).toVar();
			c.assign( mix( c, c.mul( vec3( .42, .36, .35 ) ), ck.mul( smoothstep( .52, .78, vr ) ).mul( sub( 1., so ) ).mul( .75 ) ) );
			const fl_ = float( sub( 1., smoothstep( .08, .24, sl ) ) ).toVar();
			c.assign( mix( c, mix( mix( vec3( .43, .245, .140 ), vec3( .50, .335, .215 ), n2 ).mul( add( .8, mul( .4, g1.a ) ) ), plT( p, fp, n1, n2, g1 ), mul( .75, smoothstep( 1190., 1225., z ) ) ), fl_.mul( .85 ) ) );
			c.assign( mix( c, c.mul( .9 ).add( vec3( .03, .02, .012 ) ), smoothstep( .55, .85, sed ).mul( .5 ) ) );
			a.assign( mix( a, c, B.get( 'ca' ).mul( sub( 1., B.get( 'sa' ) ) ) ) );
			g3.addAssign( vec3( 0., 0., 1. ).mul( B.get( 'ca' ) ).mul( ck ).mul( vn( vec2( z.mul( .5 ), n2.mul( 5. ) ) ).sub( .5 ) ).mul( 1.4 ).mul( f1 ) );

		} );

		If( true, () => {

			const mk = float( smoothstep( .12, .62, B.get( 'pl' ).add( mul( .30, n2.sub( .5 ) ) ) ) ).toVar();

			If( mk.greaterThan( .01 ), () => {

				const qp = vec2( p ).toVar();

				If( in_.lessThan( 1. ).and( zwQ( p ) ), () => {

					qp.assign( zwB( p ) );

				} );

				const T = float( add( 1096., qp.x.sub( 14000. ).mul( .0011 ) ).add( qp.y.sub( 64000. ).mul( .0042 ) ) ).toVar();
				const fl_ = float( sub( 1., smoothstep( .10, .34, sl ) ) ).toVar();
				const c = vec3( plS( P, n, sl, n1, n2, tn, T ) ).toVar();
				const to = vec3( plT( p, fp, n1, n2, g1 ) ).toVar();
				const nis = float( smoothstep( 60., 170., T.sub( z ) ) ).toVar();
				const pi = vec3( mix( vec3( .470, .235, .125 ), vec3( .545, .315, .185 ), n2 ).mul( add( .84, mul( .32, g1.a ) ) ) ).toVar();
				c.assign( mix( c, mix( to, pi, nis ), fl_.mul( .92 ) ) );
				c.assign( mix( c, vec3( .560, .420, .300 ).mul( add( .8, mul( .4, g1.a ) ) ), ch.mul( nis ).mul( fl_ ).mul( .7 ) ) );
				a.assign( mix( a, c, mk.mul( sub( 1., mul( .75, B.get( 'ej' ) ) ) ) ) );
				g3.addAssign( vec3( 0., 0., 1. ).mul( mk ).mul( smoothstep( .5, 1.1, sl ) ).mul( vn( vec2( z.mul( .5 ), n2.mul( 5. ) ) ).sub( .5 ) ).mul( 1.4 ).mul( f1 ) );

			} );

		} );

		If( B.get( 'salt' ).greaterThan( .01 ), () => {

			const k0 = vec4( mix( vec4( .5 ).mul( vec4( 1., 1., .4, 1. ) ), uD_s( p.div( 15. ), 4. ), sub( 1., smoothstep( .04, .22, fp ) ) ) ).toVar(), k1 = vec4( mix( vec4( .5 ).mul( vec4( 1., 1., .4, 1. ) ), uD_s( p.add( 9. ).div( 118. ), 4. ), sub( 1., smoothstep( .3, 1.6, fp ) ) ) ).toVar();
			const rg_ = float( smoothstep( .40, .95, k0.b ) ).toVar();
			const c = vec3( mix( vec3( .70, .685, .655 ), vec3( .86, .855, .845 ), rg_ ) ).toVar();
			c.mulAssign( mix( 1., .90, smoothstep( .4, .9, k1.b ) ) );
			c.assign( mix( c, vec3( .52, .44, .35 ), smoothstep( .95, .35, B.get( 'salt' ).add( mul( .25, n2.sub( .5 ) ) ) ).mul( .8 ) ) );
			c.mulAssign( add( .93, mul( .12, n1 ) ) );
			a.assign( mix( a, c, B.get( 'salt' ) ) );
			d.assign( mix( d, k0.rg.mul( 2. ).sub( 1. ).mul( .9 ), B.get( 'salt' ) ) );

		} );

		If( B.get( 'rz' ).greaterThan( .01 ), () => {

			a.assign( mix( a, vec3( .070, .135, .150 ), B.get( 'rz' ) ) );
			wetI.assign( max( wetI, B.get( 'rz' ) ) );
			d.mulAssign( sub( 1., B.get( 'rz' ) ) );
			g3.mulAssign( sub( 1., B.get( 'rz' ) ) );

		} );

		If( B.get( 'ice' ).greaterThan( .01 ), () => {

			const I = float( smoothstep( .25, .6, B.get( 'ice' ).add( mul( .3, r1.b.sub( .5 ) ) ) ) ).toVar();
			const dr = vec2( normalize( B.get( 'fl' ).rg.mul( 2. ).sub( 1. ).add( 1e-3 ) ) ).toVar();
			const sp = float( B.get( 'fl' ).b ).toVar();
			const nev = float( smoothstep( 2050., 2500., z.add( mul( 300., n1.sub( .5 ) ) ) ) ).toVar();
			const st = float( smoothstep( .10, .30, sl ) ).toVar();
			const ci = float( clamp( smoothstep( .36, .62, fb( p.div( 760. ).add( 13. ) ) ).mul( .75 ).add( st.mul( .9 ) ), 0., 1. ).mul( sub( 1., nev.mul( .75 ) ) ) ).toVar();
			const ff1 = float( sub( 1., smoothstep( 1.6, 7., fp ) ) ).toVar(), ff2 = float( sub( 1., smoothstep( .4, 1.8, fp ) ) ).toVar();
			const c1 = vec4( cry( p, dr, 260., 1. ) ).toVar(), c2 = vec4( cry( p, dr, 83., 2. ) ).toVar();
			const hole = float( max( smoothstep( .42, .12, c1.b ).mul( ff1 ), mul( .8, smoothstep( .42, .10, c2.b ) ).mul( ff2 ) ).mul( ci ) ).toVar();
			hole.assign( max( hole, ci.mul( .28 ).mul( sub( 1., ff1 ) ) ) );
			const ic = vec3( mix( vec3( .60, .70, .76 ), vec3( .80, .86, .89 ), clamp( n2.mul( .6 ).add( g1.a.mul( .5 ) ), 0., 1. ) ) ).toVar();
			const dirt = float( smoothstep( .45, .75, fb( vec2( dot( p, vec2( dr.y.negate(), dr.x ) ).div( 170. ), dot( p, dr ).div( 2600. ) ) ) ).mul( smoothstep( 1900., 900., z ) ) ).toVar();
			ic.assign( mix( ic, vec3( .42, .42, .41 ), dirt.mul( .55 ) ) );
			const cliff = float( smoothstep( .55, 1.1, sl ) ).toVar();
			ic.assign( mix( ic, mix( vec3( .30, .56, .71 ), vec3( .62, .77, .84 ), vn( vec2( p.x.mul( .031 ).add( p.y.mul( .024 ) ).add( z.mul( .02 ) ), z.mul( .11 ).add( p.x.mul( .01 ) ) ) ) ), cliff.mul( .8 ).mul( smoothstep( 1700., 1250., z ) ) ) );
			ic.assign( mix( ic, vec3( .055, .255, .42 ), hole.mul( .92 ) ) );
			const pd = float( smoothstep( .70, .735, fb( p.div( 210. ).add( 31. ) ) ).mul( sub( 1., st ) ).mul( sub( 1., nev ) ).mul( sub( 1., hole ) ).mul( step( 850., z ) ) ).toVar();
			ic.assign( mix( ic, vec3( .030, .23, .37 ), pd ) );
			wetI.assign( pd.mul( I ) );
			ic.assign( mix( ic, vec3( .86, .885, .93 ), nev.mul( sub( 1., mul( .5, hole ) ) ) ) );
			const db = vec3( mix( vec3( .17, .155, .145 ), vec3( .29, .27, .25 ), g1.a ).mul( add( .75, mul( .5, g0.a ) ) ) ).toVar();
			const mo = float( smoothstep( .30, .62, B.get( 'mo' ).add( mul( .35, r2.b.sub( .5 ) ) ).add( mul( .2, n2.sub( .5 ) ) ) ) ).toVar();
			ic.assign( mix( ic, db, mo.mul( .9 ) ) );
			a.assign( mix( a, ic, I ) );
			g3.assign( mix( g3, vec3( c1.rg.mul( ff1 ).mul( .75 ).add( c2.rg.mul( ff2 ).mul( .55 ) ).mul( ci ).mul( sub( 1., pd ) ).add( g1.rg.mul( 2. ).sub( 1. ).mul( .05 ) ), 0. ), I ) );
			rk.assign( mix( rk, 1., I ) );
			d.mulAssign( sub( 1., I ) );
			cold.assign( mix( cold, - 3., I ) );

		} ).ElseIf( B.get( 'mo' ).greaterThan( .01 ), () => {

			const db = vec3( mix( vec3( .20, .185, .17 ), vec3( .33, .31, .285 ), g1.a ).mul( add( .75, mul( .5, g0.a ) ) ) ).toVar();
			a.assign( mix( a, db, smoothstep( .1, .6, B.get( 'mo' ).add( mul( .4, n2.sub( .5 ) ) ) ).mul( .85 ) ) );

		} );

	} );

	a.mulAssign( mix( 1., add( .62, mul( .70, smoothstep( - .35, .35, cv.negate() ) ) ), rk.mul( .8 ) ) );
	a.mulAssign( mix( 1., add( .30, mul( 1.4, r1.b.mul( .4 ).add( r2.b.mul( .6 ) ) ) ), rk.mul( .85 ).mul( sub( 1., mul( .4, far ) ) ) ) );
	const tx = float( r1.b.mul( .5 ).add( r2.b.mul( .5 ) ).sub( .5 ) ).toVar();
	const sx = float( z.sub( 2260. ).add( mul( 620., cold ) ).add( mul( 520., n.y ) ).sub( mul( 560., n1.sub( .45 ) ) ).sub( mul( 260., n2.sub( .5 ) ) ).add( mul( 520., cv ) ).add( mul( 420., tx ) ) ).toVar();
	const sn = float( smoothstep( - 60., 170., sx.sub( uSn ) ) ).toVar();
	sn.mulAssign( smoothstep( .10, - .10, sl.sub( 1.14 ).sub( mul( .42, smoothstep( 2700., 3900., z ) ) ).add( mul( 1.5, tx ) ).add( mul( .30, n2.sub( .5 ) ) ).sub( mul( .45, cv ) ) ) );
	sn.mulAssign( sub( 1., vol.mul( smoothstep( 3.4, 1.4, q ) ).mul( .98 ) ) );
	sn.mulAssign( mix( 1., .45, vol ) );

	If( uSw.greaterThan( .005 ), () => {

		const fc = float( uSw.mul( add( 1., mul( .30, smoothstep( 900., 2400., z ) ) ) ).add( mul( .42, smoothstep( .10, .80, uSg.mul( add( 1., mul( .6, smoothstep( 900., 2400., z ) ) ) ) ) ) ) ).toVar();
		const tr_ = float( mul( .26, n2 ).add( mul( .24, n1 ) ).add( mul( .34, r1.b.mul( .5 ).add( r2.b.mul( .5 ) ) ) ).add( mul( .95, smoothstep( .42, 1.25, sl ) ) ).sub( mul( .24, cv ) ).sub( mul( .22, n.y ) ).add( mul( .12, smoothstep( .02, .3, du ) ) ) ).toVar();
		const fr = float( smoothstep( tr_.sub( .05 ), tr_.add( .13 ), fc ) ).toVar();
		fr.mulAssign( sub( 1., smoothstep( 2.4, 1.0, q ).mul( .96 ) ) );
		sn.assign( max( sn, fr ) );

	} );

	const a0 = vec3( a ).toVar();
	a.assign( mix( a, vec3( .86, .885, .93 ).mul( mix( 1., .93, n2 ) ), sn ) );
	d.mulAssign( sub( 1., mul( .78, sn ) ) );
	g3.mulAssign( sub( 1., mul( .6, sn ) ) );
	const m = Mt().toVar();
	m.get( 'a0' ).assign( a0 );
	m.get( 'sx' ).assign( sx );
	const lod = float( div( 1., add( 1., fp.mul( .05 ) ) ) ).toVar();
	m.get( 'a' ).assign( a );
	g3.subAssign( n.mul( dot( g3, n ) ) );
	m.get( 'n' ).assign( normalize( vec3( n.xy.sub( d.mul( n.z ).mul( .55 ).mul( lod ) ), n.z ).sub( g3.mul( rk ).mul( lod ).mul( 1.25 ) ) ) );
	m.get( 'snow' ).assign( sn );
	m.get( 'wet' ).assign( max( wet, wetI ) );

	return m;

}, { P: 'vec3', nm: 'vec4', fp: 'float', return: 'Mt' } );

export const ortoF = /*@__PURE__*/ Fn( ( [ vUv ] ) => {

	const p = vec2( vec2( vUv.x.sub( .5 ), vUv.y.mul( 2. ).sub( .5 ) ).mul( SZ ) ).toVar();
	const m = mat_( vec3( p, hgt( p, 1. ) ), uN_l( vUv, 1. ), 24. ).toVar();

	return vec4( sqrt( m.get( 'a0' ) ), clamp( m.get( 'sx' ).add( 2600. ).div( 5100. ), 0., 1. ) );

}, { vUv: 'vec2', return: 'vec4' } );
